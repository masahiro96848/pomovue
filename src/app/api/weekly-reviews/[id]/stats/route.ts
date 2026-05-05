import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { DAY_LABELS_JA } from "@shared/lib/date";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { user } = await requireAuth();

    const { id } = await params;

    const review = await prisma.weeklyReview.findUnique({
      where: { id, userId: user.id },
    });
    if (!review) return errorResponse("not_found", "レビューが見つかりません");

    const weekEnd = new Date(review.weekStartDate);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    weekEnd.setUTCHours(23, 59, 59, 999);

    // その週のポモドーロセッション（完了分）を取得
    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: review.weekStartDate, lte: weekEnd },
      },
      include: { task: { select: { goal: { select: { name: true, color: true } } } } },
    });

    // その週の中断ポモドーロを取得
    const interruptedEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: false,
        startedAt: { gte: review.weekStartDate, lte: weekEnd },
      },
    });

    // 曜日別ポモドーロ数
    const dayCountMap = new Map<number, number>();
    for (const entry of timeEntries) {
      const day = new Date(entry.startedAt).getUTCDay();
      dayCountMap.set(day, (dayCountMap.get(day) ?? 0) + 1);
    }

    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    const byDayOfWeek = dayOrder.map((dayIndex) => ({
      day: DAY_LABELS_JA[dayIndex],
      count: dayCountMap.get(dayIndex) ?? 0,
    }));

    // ゴール別ポモドーロ数 + 作業時間
    const goalMap = new Map<
      string,
      { goalName: string; goalColor: string | null; pomodoroCount: number; totalMinutes: number }
    >();
    for (const entry of timeEntries) {
      const goalName = entry.task.goal?.name ?? "未分類";
      const goalColor = entry.task.goal?.color ?? null;
      const existing = goalMap.get(goalName);
      if (existing) {
        existing.pomodoroCount += 1;
        existing.totalMinutes += entry.durationMinutes;
      } else {
        goalMap.set(goalName, {
          goalName,
          goalColor,
          pomodoroCount: 1,
          totalMinutes: entry.durationMinutes,
        });
      }
    }
    const byGoal = Array.from(goalMap.values()).sort((a, b) => b.pomodoroCount - a.pomodoroCount);

    // 集中度分布（focusLevel が null のエントリは除外）
    const focusCountMap = new Map<string, number>();
    for (const entry of timeEntries) {
      if (entry.focusLevel) {
        focusCountMap.set(entry.focusLevel, (focusCountMap.get(entry.focusLevel) ?? 0) + 1);
      }
    }
    const focusTotal = Array.from(focusCountMap.values()).reduce((sum, c) => sum + c, 0);
    const byFocusLevel = (["high", "medium", "low"] as const).map((level) => {
      const count = focusCountMap.get(level) ?? 0;
      return {
        level,
        count,
        percentage: focusTotal > 0 ? Math.round((count / focusTotal) * 100) : 0,
      };
    });

    // 中断統計
    const completedCount = timeEntries.length;
    const interruptedCount = interruptedEntries.length;
    const totalSessions = completedCount + interruptedCount;
    const interruptionRate =
      totalSessions > 0 ? Math.round((interruptedCount / totalSessions) * 100) : 0;

    const reasonCountMap = new Map<string, number>();
    for (const entry of interruptedEntries) {
      const reason = entry.interruptionReason ?? "other";
      reasonCountMap.set(reason, (reasonCountMap.get(reason) ?? 0) + 1);
    }
    const byReason = Array.from(reasonCountMap.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    const interruptionStats = {
      completedCount,
      interruptedCount,
      interruptionRate,
      byReason,
    };

    return successResponse({ byDayOfWeek, byGoal, byFocusLevel, interruptionStats });
  } catch (error) {
    return handleApiError(error);
  }
}

import { prisma } from "@external/client/db/prisma";
import { upsertWeeklyReviewSchema } from "@external/dto/weekly-review/weekly-review.dto";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { DAY_LABELS_JA, getSundayUTC } from "@shared/lib/date";

/** 週の開始日（日曜）から終了日（土曜）を計算 */
function getSaturdayUTC(sunday: Date): Date {
  const saturday = new Date(sunday);
  saturday.setUTCDate(saturday.getUTCDate() + 6);
  saturday.setUTCHours(0, 0, 0, 0);
  return saturday;
}

/** 週の終了境界（土曜 23:59:59.999 UTC）— DB クエリ用 */
function getWeekEndBoundaryUTC(sunday: Date): Date {
  const end = new Date(sunday);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
}

/** Date → "YYYY-MM-DD"（UTC） */
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const currentWeekStart = getSundayUTC(new Date());

    // start クエリパラメータで対象週を決定
    // 省略時は「直前の完結した週」（今週の1つ前）をデフォルトにする
    const { searchParams } = new URL(req.url);
    const startParam = searchParams.get("start");

    let targetWeekStart: Date;
    if (startParam) {
      targetWeekStart = new Date(`${startParam}T00:00:00.000Z`);
    } else {
      const prevWeekStart = new Date(currentWeekStart);
      prevWeekStart.setUTCDate(prevWeekStart.getUTCDate() - 7);
      targetWeekStart = prevWeekStart;
    }

    const targetSaturday = getSaturdayUTC(targetWeekStart);
    const targetWeekEndBoundary = getWeekEndBoundaryUTC(targetWeekStart);

    // --- ナビゲーション範囲を TimeEntry から算出 ---
    const oldestEntry = await prisma.timeEntry.findFirst({
      where: { userId: user.id, sessionType: "pomodoro" },
      orderBy: { startedAt: "asc" },
      select: { startedAt: true },
    });

    // TimeEntry がなければデータなし
    if (!oldestEntry) {
      return successResponse({
        review: null,
        stats: null,
        navigation: { prevWeekStart: null, nextWeekStart: null },
      });
    }

    const oldestWeekStart = getSundayUTC(new Date(oldestEntry.startedAt));

    // --- 完了ポモドーロ ---
    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: targetWeekStart, lte: targetWeekEndBoundary },
      },
      include: {
        task: {
          select: {
            goal: { select: { name: true, color: true } },
          },
        },
      },
    });

    // --- 中断ポモドーロ ---
    const interruptedEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: false,
        startedAt: { gte: targetWeekStart, lte: targetWeekEndBoundary },
      },
    });

    // --- サマリー ---
    const pomodoroCount = timeEntries.length;
    const totalMinutes = timeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

    const activeDaysSet = new Set<number>();
    for (const entry of timeEntries) {
      activeDaysSet.add(new Date(entry.startedAt).getUTCDay());
    }
    const activeDays = activeDaysSet.size;

    const summary = {
      pomodoroCount,
      totalMinutes,
      activeDays,
      avgPomodorosPerDay: activeDays > 0 ? Math.round((pomodoroCount / activeDays) * 10) / 10 : 0,
      avgMinutesPerDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
    };

    // --- 曜日別ポモドーロ数（日〜土） ---
    const dayCountMap = new Map<number, number>();
    for (const entry of timeEntries) {
      const day = new Date(entry.startedAt).getUTCDay();
      dayCountMap.set(day, (dayCountMap.get(day) ?? 0) + 1);
    }
    const dayOrder = [0, 1, 2, 3, 4, 5, 6];
    const byDayOfWeek = dayOrder.map((dayIndex) => ({
      day: DAY_LABELS_JA[dayIndex],
      count: dayCountMap.get(dayIndex) ?? 0,
    }));

    // --- ゴール別 ---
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

    // --- 集中度分布 ---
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

    // --- 中断統計 ---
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

    const interruptionStats = { completedCount, interruptedCount, interruptionRate, byReason };

    // --- 前週サマリー（差分表示用） ---
    const prevWeekStart = new Date(targetWeekStart);
    prevWeekStart.setUTCDate(prevWeekStart.getUTCDate() - 7);
    const prevWeekEndBoundary = getWeekEndBoundaryUTC(prevWeekStart);

    const prevTimeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: prevWeekStart, lte: prevWeekEndBoundary },
      },
      select: { startedAt: true, durationMinutes: true },
    });

    let prevWeekSummary: {
      pomodoroCount: number;
      totalMinutes: number;
      activeDays: number;
      avgPomodorosPerDay: number;
      avgMinutesPerDay: number;
    } | null = null;

    if (prevTimeEntries.length > 0) {
      const prevPomodoroCount = prevTimeEntries.length;
      const prevTotalMinutes = prevTimeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
      const prevActiveDaysSet = new Set<number>();
      for (const entry of prevTimeEntries) {
        prevActiveDaysSet.add(new Date(entry.startedAt).getUTCDay());
      }
      const prevActiveDays = prevActiveDaysSet.size;
      prevWeekSummary = {
        pomodoroCount: prevPomodoroCount,
        totalMinutes: prevTotalMinutes,
        activeDays: prevActiveDays,
        avgPomodorosPerDay:
          prevActiveDays > 0 ? Math.round((prevPomodoroCount / prevActiveDays) * 10) / 10 : 0,
        avgMinutesPerDay: prevActiveDays > 0 ? Math.round(prevTotalMinutes / prevActiveDays) : 0,
      };
    }

    // --- ナビゲーション（最古の週〜前週の範囲で移動可能、今週は未完結なので除外） ---
    const nextWeekNav = new Date(targetWeekStart);
    nextWeekNav.setUTCDate(nextWeekNav.getUTCDate() + 7);

    const hasPrev = prevWeekStart.getTime() >= oldestWeekStart.getTime();
    const hasNext = nextWeekNav.getTime() < currentWeekStart.getTime();

    // --- ふりかえりノート ---
    const weeklyReview = await prisma.weeklyReview.findUnique({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: targetWeekStart },
      },
      select: { achievement: true, improvement: true, nextAction: true, memo: true },
    });

    return successResponse({
      review: {
        weekStartDate: toDateStr(targetWeekStart),
        weekEndDate: toDateStr(targetSaturday),
        pomodoroCount,
        totalMinutes,
        summary,
        reflectionNote: weeklyReview
          ? {
              achievement: weeklyReview.achievement,
              improvement: weeklyReview.improvement,
              nextAction: weeklyReview.nextAction,
              memo: weeklyReview.memo,
            }
          : null,
      },
      prevWeekSummary,
      stats: { byDayOfWeek, byGoal, byFocusLevel, interruptionStats },
      navigation: {
        prevWeekStart: hasPrev ? toDateStr(prevWeekStart) : null,
        nextWeekStart: hasNext ? toDateStr(nextWeekNav) : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const { user } = await requireAuth();
    const body: unknown = await req.json();
    const parsed = upsertWeeklyReviewSchema.parse(body);

    const weekStart = new Date(`${parsed.weekStartDate}T00:00:00.000Z`);
    const noteData: Record<string, string | null> = {
      achievement: parsed.achievement ?? null,
      improvement: parsed.improvement ?? null,
      nextAction: parsed.nextAction ?? null,
      memo: parsed.memo ?? null,
    };

    const review = await prisma.weeklyReview.upsert({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: weekStart },
      },
      update: noteData,
      create: {
        userId: user.id,
        weekStartDate: weekStart,
        ...noteData,
      },
      select: { achievement: true, improvement: true, nextAction: true, memo: true },
    });

    return successResponse(review);
  } catch (error) {
    return handleApiError(error);
  }
}

import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { id } = await params;

    const review = await prisma.weeklyReview.findUnique({
      where: { id, userId: user.id },
    });
    if (!review) return errorResponse("not_found", "レビューが見つかりません");

    const weekEnd = new Date(review.weekStartDate);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // その週のポモドーロセッションを取得
    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: review.weekStartDate, lte: weekEnd },
      },
      include: {
        task: { select: { id: true, title: true, goalId: true, estimatedPomodoros: true } },
        goal: { select: { name: true } },
      },
    });

    // サマリー
    const pomodoroCount = timeEntries.length;
    const totalMinutes = timeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

    const activeDaysSet = new Set<number>();
    for (const entry of timeEntries) {
      activeDaysSet.add(new Date(entry.startedAt).getDay());
    }
    const activeDays = activeDaysSet.size;

    const summary = {
      pomodoroCount,
      totalMinutes,
      activeDays,
      avgPomodorosPerDay: activeDays > 0 ? Math.round((pomodoroCount / activeDays) * 10) / 10 : 0,
      avgMinutesPerDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
    };

    // タスク別ランキング
    const taskMap = new Map<
      string,
      {
        taskId: string;
        taskTitle: string;
        goalName: string | null;
        pomodoroCount: number;
        totalMinutes: number;
        estimatedPomodoros: number | null;
      }
    >();
    for (const entry of timeEntries) {
      const key = entry.task.id;
      const existing = taskMap.get(key);
      if (existing) {
        existing.pomodoroCount += 1;
        existing.totalMinutes += entry.durationMinutes;
      } else {
        taskMap.set(key, {
          taskId: entry.task.id,
          taskTitle: entry.task.title,
          goalName: entry.goal?.name ?? null,
          pomodoroCount: 1,
          totalMinutes: entry.durationMinutes,
          estimatedPomodoros: entry.task.estimatedPomodoros,
        });
      }
    }
    const taskRanking = Array.from(taskMap.values()).sort(
      (a, b) => b.pomodoroCount - a.pomodoroCount,
    );

    // 前週のポモドーロ統計
    const prevMonday = new Date(review.weekStartDate);
    prevMonday.setDate(prevMonday.getDate() - 7);
    const prevSunday = new Date(prevMonday);
    prevSunday.setDate(prevSunday.getDate() + 6);
    prevSunday.setHours(23, 59, 59, 999);

    const prevEntries = await prisma.timeEntry.aggregate({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: prevMonday, lte: prevSunday },
      },
      _count: true,
      _sum: { durationMinutes: true },
    });

    return successResponse({
      id: review.id,
      weekStartDate: review.weekStartDate,
      weekEndDate: weekEnd.toISOString(),
      pomodoroCount,
      totalMinutes,
      prevPomodoroCount: prevEntries._count,
      prevTotalMinutes: prevEntries._sum.durationMinutes ?? 0,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      summary,
      taskRanking,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

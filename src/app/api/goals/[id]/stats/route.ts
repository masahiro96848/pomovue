import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { getMondayJST } from "@shared/lib/date";

type RouteParams = { params: Promise<{ id: string }> };

const WEEKLY_TREND_WEEKS = 12;
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const formatWeekStart = (d: Date): string => d.toISOString().slice(0, 10);

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { user } = await requireAuth();
    const { id } = await params;

    const goal = await prisma.goal.findUnique({ where: { id, userId: user.id } });
    if (!goal) return errorResponse("not_found", "ゴールが見つかりません");

    // 直近 12 週のレンジ（JST 月曜起点）
    const thisWeekStart = getMondayJST(new Date());
    const nextWeekStart = new Date(thisWeekStart.getTime() + ONE_WEEK_MS);
    const trendStart = new Date(thisWeekStart.getTime() - ONE_WEEK_MS * (WEEKLY_TREND_WEEKS - 1));

    const [cumulative, todoCount, doneCount, weeklyPomodoros, trendEntries] = await Promise.all([
      prisma.timeEntry.aggregate({
        _count: { id: true },
        _sum: { durationMinutes: true },
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          task: { goalId: goal.id },
        },
      }),
      prisma.task.count({ where: { userId: user.id, goalId: goal.id, status: { not: "done" } } }),
      prisma.task.count({ where: { userId: user.id, goalId: goal.id, status: "done" } }),
      prisma.timeEntry.count({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          task: { goalId: goal.id },
          startedAt: { gte: thisWeekStart, lt: nextWeekStart },
        },
      }),
      prisma.timeEntry.findMany({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          task: { goalId: goal.id },
          startedAt: { gte: trendStart, lt: nextWeekStart },
        },
        select: { startedAt: true },
      }),
    ]);

    // 12 週ぶん の空バケットを作って件数を埋める
    const buckets: { weekStart: string; pomodoroCount: number }[] = [];
    for (let i = 0; i < WEEKLY_TREND_WEEKS; i += 1) {
      const start = new Date(trendStart.getTime() + ONE_WEEK_MS * i);
      buckets.push({ weekStart: formatWeekStart(start), pomodoroCount: 0 });
    }
    for (const entry of trendEntries) {
      const offsetWeeks = Math.floor(
        (entry.startedAt.getTime() - trendStart.getTime()) / ONE_WEEK_MS,
      );
      if (offsetWeeks >= 0 && offsetWeeks < WEEKLY_TREND_WEEKS) {
        const bucket = buckets[offsetWeeks];
        if (bucket) bucket.pomodoroCount += 1;
      }
    }

    return successResponse({
      cumulativePomodoroCount: cumulative._count.id,
      cumulativeWorkMinutes: cumulative._sum.durationMinutes ?? 0,
      weeklyPomodoroCount: weeklyPomodoros,
      todoTaskCount: todoCount,
      doneTaskCount: doneCount,
      weeklyTrend: buckets,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

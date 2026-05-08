import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { isValidDateString } from "@lib/api-validation";

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const { searchParams } = new URL(req.url);
    const weekStart = searchParams.get("weekStart");
    const weekEnd = searchParams.get("weekEnd");
    const today = searchParams.get("today");

    if (!weekStart || !weekEnd || !today) {
      return errorResponse("validation_error", "weekStart, weekEnd, today は必須です", 422);
    }

    if (!isValidDateString(weekStart) || !isValidDateString(weekEnd) || !isValidDateString(today)) {
      return errorResponse("validation_error", "日付の形式が不正です（YYYY-MM-DD）", 422);
    }

    const weekStartDate = new Date(weekStart);
    const weekEndDate = new Date(weekEnd);
    const todayStart = new Date(today);
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setUTCHours(23, 59, 59, 999);

    const tasks = await prisma.task.findMany({
      where: {
        userId: user.id,
        OR: [
          // 今週の scheduledDate を持つタスク
          {
            scheduledDate: {
              gte: weekStartDate,
              lte: weekEndDate,
            },
          },
          // 過去の未完了タスク（自動繰り越し）
          {
            scheduledDate: {
              lt: weekStartDate,
            },
            status: { not: "done" },
          },
          // 未割当タスク（scheduledDate なし・未完了）
          {
            scheduledDate: null,
            status: { not: "done" },
          },
          // 今日に追加されたタスク
          {
            addedToTodayAt: {
              gte: todayStart,
              lte: todayEnd,
            },
          },
          // 今日完了したタスク
          {
            status: "done",
            completedAt: {
              gte: todayStart,
              lte: todayEnd,
            },
          },
        ],
      },
      include: {
        goal: {
          select: { id: true, name: true, color: true },
        },
        _count: {
          select: {
            timeEntries: {
              where: { sessionType: "pomodoro", completed: true },
            },
          },
        },
        timeEntries: {
          where: { sessionType: "pomodoro" },
          select: { durationMinutes: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const data = tasks.map((task) => {
      const { _count, timeEntries, ...rest } = task;
      const totalMinutes = timeEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
      return { ...rest, pomodoroCount: _count.timeEntries, totalMinutes };
    });

    return successResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}

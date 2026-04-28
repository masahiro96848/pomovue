import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { isValidDateString } from "@lib/api-validation";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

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
      },
      orderBy: { createdAt: "desc" },
    });

    const data = tasks.map((task) => {
      const { _count, ...rest } = task;
      return { ...rest, pomodoroCount: _count.timeEntries };
    });

    return successResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}

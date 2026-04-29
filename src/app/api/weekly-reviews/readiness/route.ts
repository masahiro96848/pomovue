import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { getMondayUTC, toDateStringUTC } from "@shared/lib/date";

const MIN_POMODOROS_FOR_READY = 4;
const MIN_ACTIVE_DAYS_FOR_READY = 2;

function getWeekEndUTC(monday: Date): Date {
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  sunday.setUTCHours(23, 59, 59, 999);
  return sunday;
}

export async function GET() {
  try {
    const { user } = await requireAuth();

    const monday = getMondayUTC(new Date());
    const sunday = getWeekEndUTC(monday);

    // 今週のポモドーロ取得
    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: monday, lte: sunday },
      },
      select: { startedAt: true },
    });

    const pomodoroCount = timeEntries.length;

    // アクティブ日数を集計（UTC 日付ベース）
    const activeDaySet = new Set<string>();
    for (const entry of timeEntries) {
      activeDaySet.add(toDateStringUTC(new Date(entry.startedAt)));
    }
    const activeDays = activeDaySet.size;

    // 今週のレビューを取得（なければ作成）
    const review = await prisma.weeklyReview.upsert({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: monday },
      },
      update: {},
      create: {
        userId: user.id,
        weekStartDate: monday,
        completedTaskCount: 0,
      },
    });

    const isReviewCompleted = review.reflection !== null && review.reflection.trim() !== "";

    const remainingPomodoros = Math.max(0, MIN_POMODOROS_FOR_READY - pomodoroCount);
    const remainingActiveDays = Math.max(0, MIN_ACTIVE_DAYS_FOR_READY - activeDays);

    return successResponse({
      weekStartDate: monday.toISOString(),
      pomodoroCount,
      activeDays,
      reviewId: review.id,
      isReviewCompleted,
      remainingPomodoros,
      remainingActiveDays,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

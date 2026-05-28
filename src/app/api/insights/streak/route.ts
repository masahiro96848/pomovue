import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";
import { calculateStreaks } from "@shared/lib/streak";

const STREAK_DAYS_LIMIT = 365;

export async function GET() {
  try {
    const { user } = await requireAuth();

    const todayJST = getTodayJST();
    const todayStr = toDateStringJST(todayJST);
    const weekStart = getMondayJST(todayJST);
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const [dbUser, daysRaw, completedThisWeek] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: { weeklyPomodoroGoal: true },
      }),
      // 直近 365 日の活動日（重複なし）を DB 側で取得
      prisma.$queryRaw<{ day: string }[]>`
        SELECT DISTINCT TO_CHAR(DATE("started_at" AT TIME ZONE 'Asia/Tokyo'), 'YYYY-MM-DD') AS day
        FROM "time_entries"
        WHERE "user_id" = ${user.id}::uuid
          AND "session_type"::text = 'pomodoro'
          AND "completed" = true
        ORDER BY day DESC
        LIMIT ${STREAK_DAYS_LIMIT}
      `,
      prisma.timeEntry.count({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          startedAt: { gte: weekStart, lt: weekEnd },
        },
      }),
    ]);

    const activeDays = daysRaw.map((d) => d.day);
    const { currentStreak } = calculateStreaks(activeDays, todayStr);

    const weeklyProgress =
      dbUser?.weeklyPomodoroGoal != null
        ? { completed: completedThisWeek, goal: dbUser.weeklyPomodoroGoal }
        : null;

    return successResponse({ currentStreak, weeklyProgress });
  } catch (error) {
    return handleApiError(error);
  }
}

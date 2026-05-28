import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";

export async function GET() {
  try {
    const { user } = await requireAuth();

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { weeklyPomodoroGoal: true },
    });

    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
      },
      select: { startedAt: true },
      orderBy: { startedAt: "asc" },
    });

    // ----- 連続日数 -----
    const daySet = new Set<string>();
    for (const entry of timeEntries) {
      daySet.add(toDateStringJST(new Date(entry.startedAt)));
    }

    const todayJST = getTodayJST();
    const todayStr = toDateStringJST(todayJST);

    let currentStreak = 0;
    const checkDate = new Date(todayStr);
    if (!daySet.has(toDateStringJST(checkDate))) {
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }
    while (daySet.has(toDateStringJST(checkDate))) {
      currentStreak++;
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }

    // ----- 今週の進捗 -----
    const weekStart = getMondayJST(new Date());
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const completedThisWeek = timeEntries.reduce((sum, entry) => {
      const t = new Date(entry.startedAt).getTime();
      return t >= weekStart.getTime() && t < weekEnd.getTime() ? sum + 1 : sum;
    }, 0);

    const weeklyProgress =
      dbUser?.weeklyPomodoroGoal != null
        ? { completed: completedThisWeek, goal: dbUser.weeklyPomodoroGoal }
        : null;

    return successResponse({ currentStreak, weeklyProgress });
  } catch (error) {
    return handleApiError(error);
  }
}

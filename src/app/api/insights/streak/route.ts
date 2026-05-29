import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { CACHE_PRESETS, withCacheControl } from "@lib/api-cache";
import { handleApiError, successResponse } from "@lib/api-response";
import { addDaysUTC } from "@lib/time-window";
import { fetchActiveDays } from "@server/_logic/insights/streak/fetch-active-days";
import { fetchWeeklyProgress } from "@server/_logic/insights/streak/fetch-weekly-progress";
import { getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";
import { calculateStreaks } from "@shared/lib/streak";

const STREAK_DAYS_LIMIT = 365;

export async function GET() {
  try {
    const { user } = await requireAuth();

    const todayJST = getTodayJST();
    const todayStr = toDateStringJST(todayJST);
    const weekStart = getMondayJST(todayJST);
    const weekEnd = addDaysUTC(weekStart, 7);

    const [activeDays, weeklyProgress] = await Promise.all([
      fetchActiveDays(prisma, user.id, STREAK_DAYS_LIMIT),
      fetchWeeklyProgress(prisma, user.id, weekStart, weekEnd),
    ]);

    const { currentStreak } = calculateStreaks(activeDays, todayStr);

    const response = successResponse({ currentStreak, weeklyProgress });
    return withCacheControl(response, CACHE_PRESETS.INSIGHTS);
  } catch (error) {
    return handleApiError(error);
  }
}

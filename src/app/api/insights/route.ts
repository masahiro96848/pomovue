import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { CACHE_PRESETS, withCacheControl } from "@lib/api-cache";
import { handleApiError, successResponse } from "@lib/api-response";
import { addDaysUTC } from "@lib/time-window";
import { computeBestDay } from "@server/_logic/insights/compute-best-day";
import { fetchCompletedTotals } from "@server/_logic/insights/fetch-completed-totals";
import { fetchDayCounts } from "@server/_logic/insights/fetch-day-counts";
import { fetchMonthlySummary } from "@server/_logic/insights/fetch-monthly-summary";
import { fetchThisMonthCount } from "@server/_logic/insights/fetch-this-month-count";
import { fetchThisWeekStats } from "@server/_logic/insights/fetch-this-week-stats";
import { getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";
import { calculateStreaks } from "@shared/lib/streak";

const MONTHLY_SUMMARY_LIMIT = 6;

/** JST 月初を UTC Date で返す（JST 00:00 = UTC 前日 15:00 = UTC オフセット -9 時間） */
const getJSTMonthStartAsUTC = (year: number, monthZeroBased: number): Date =>
  new Date(Date.UTC(year, monthZeroBased, 1, -9, 0, 0, 0));

export async function GET() {
  try {
    const { user } = await requireAuth();

    const todayJST = getTodayJST();
    const todayStr = toDateStringJST(todayJST);
    const thisMonday = getMondayJST(todayJST);
    const nextMonday = addDaysUTC(thisMonday, 7);

    const year = Number(todayStr.slice(0, 4));
    const month = Number(todayStr.slice(5, 7)) - 1;
    const monthStartUTC = getJSTMonthStartAsUTC(year, month);
    const monthlyFromUTC = new Date(monthStartUTC);
    monthlyFromUTC.setUTCMonth(monthlyFromUTC.getUTCMonth() - (MONTHLY_SUMMARY_LIMIT - 1));

    const [totals, dayCounts, thisWeek, thisMonth, monthlySummary] = await Promise.all([
      fetchCompletedTotals(prisma, user.id),
      fetchDayCounts(prisma, user.id),
      fetchThisWeekStats(prisma, user.id, thisMonday, nextMonday),
      fetchThisMonthCount(prisma, user.id, monthStartUTC),
      fetchMonthlySummary(prisma, user.id, monthlyFromUTC, MONTHLY_SUMMARY_LIMIT),
    ]);

    const activeDays = dayCounts.length;
    const avgPerDay =
      activeDays > 0 ? Math.round((totals.totalPomodoros / activeDays) * 10) / 10 : 0;
    const bestDay = computeBestDay(dayCounts);
    const { currentStreak, longestStreak } = calculateStreaks(
      dayCounts.map((d) => d.day),
      todayStr,
    );

    const response = successResponse({
      totalPomodoros: totals.totalPomodoros,
      totalMinutes: totals.totalMinutes,
      currentStreak,
      longestStreak,
      thisWeek: thisWeek.completedCount,
      thisWeekMinutes: thisWeek.totalMinutes,
      thisWeekActiveDays: thisWeek.activeDays,
      thisMonth,
      bestDay,
      avgPerDay,
      monthlySummary,
    });

    return withCacheControl(response, CACHE_PRESETS.INSIGHTS);
  } catch (error) {
    return handleApiError(error);
  }
}

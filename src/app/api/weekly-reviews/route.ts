import { prisma } from "@external/client/db/prisma";
import { upsertWeeklyReviewSchema } from "@external/dto/weekly-review/weekly-review.dto";

import { requireAuth } from "@lib/api-auth";
import { CACHE_PRESETS, withCacheControl } from "@lib/api-cache";
import { handleApiError, successResponse } from "@lib/api-response";
import { addDaysUTC, getSundayUTC, getWeekEndUTC, toDateStringUTC } from "@lib/time-window";
import { aggregateWeekStats } from "@server/_logic/weekly-reviews/aggregate-week-stats";
import { aggregateWeekSummary } from "@server/_logic/weekly-reviews/aggregate-week-summary";
import { buildNavigation } from "@server/_logic/weekly-reviews/build-navigation";
import { fetchOldestWeekStart } from "@server/_logic/weekly-reviews/fetch-oldest-week-start";
import { upsertReviewNotes } from "@server/_logic/weekly-reviews/upsert-review";

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const currentWeekStart = getSundayUTC(new Date());

    // start クエリパラメータで対象週を決定（省略時は「直前の完結した週」）
    const { searchParams } = new URL(req.url);
    const startParam = searchParams.get("start");
    const targetWeekStart = startParam
      ? new Date(`${startParam}T00:00:00.000Z`)
      : addDaysUTC(currentWeekStart, -7);
    const targetWeekEnd = getWeekEndUTC(targetWeekStart);
    const prevWeekStart = addDaysUTC(targetWeekStart, -7);
    const prevWeekEnd = getWeekEndUTC(prevWeekStart);

    const [oldestWeekStart, weekStats, prevWeekSummaryRaw, weeklyReview] = await Promise.all([
      fetchOldestWeekStart(prisma, user.id),
      aggregateWeekStats(prisma, user.id, targetWeekStart, targetWeekEnd),
      aggregateWeekSummary(prisma, user.id, prevWeekStart, prevWeekEnd),
      prisma.weeklyReview.findUnique({
        where: {
          userId_weekStartDate: { userId: user.id, weekStartDate: targetWeekStart },
        },
        select: { nextAction: true, memo: true, goalSnapshot: true },
      }),
    ]);

    // TimeEntry がなければデータなし
    if (!oldestWeekStart) {
      const empty = successResponse({
        review: null,
        stats: null,
        navigation: { prevWeekStart: null, nextWeekStart: null },
      });
      return withCacheControl(empty, CACHE_PRESETS.NO_CACHE);
    }

    const prevWeekSummary = prevWeekSummaryRaw.pomodoroCount > 0 ? prevWeekSummaryRaw : null;
    const navigation = buildNavigation({
      oldestWeekStart,
      currentWeekStart,
      targetWeekStart,
    });

    const response = successResponse({
      review: {
        weekStartDate: toDateStringUTC(targetWeekStart),
        weekEndDate: toDateStringUTC(addDaysUTC(targetWeekStart, 6)),
        pomodoroCount: weekStats.summary.pomodoroCount,
        totalMinutes: weekStats.summary.totalMinutes,
        goalSnapshot: weeklyReview?.goalSnapshot ?? null,
        summary: weekStats.summary,
        reflectionNote: weeklyReview
          ? { nextAction: weeklyReview.nextAction, memo: weeklyReview.memo }
          : null,
      },
      prevWeekSummary,
      stats: {
        byDayOfWeek: weekStats.byDayOfWeek,
        byGoal: weekStats.byGoal,
        byFocusLevel: weekStats.byFocusLevel,
        interruptionStats: weekStats.interruptionStats,
        byTimeOfDay: weekStats.byTimeOfDay,
        maxStreak: weekStats.maxStreak,
      },
      navigation,
    });

    // 過去週は変動しない → CDN キャッシュに乗せる
    const isPastWeek = targetWeekStart.getTime() < currentWeekStart.getTime();
    return withCacheControl(
      response,
      isPastWeek ? CACHE_PRESETS.COMPLETED_WEEK : CACHE_PRESETS.NO_CACHE,
    );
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
    const review = await upsertReviewNotes(prisma, user.id, weekStart, {
      nextAction: parsed.nextAction ?? null,
      memo: parsed.memo ?? null,
    });

    return successResponse(review);
  } catch (error) {
    return handleApiError(error);
  }
}

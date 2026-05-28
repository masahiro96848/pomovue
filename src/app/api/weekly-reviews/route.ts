import { prisma } from "@external/client/db/prisma";
import { upsertWeeklyReviewSchema } from "@external/dto/weekly-review/weekly-review.dto";

import type { FocusLevel, InterruptionReason } from "@/generated/prisma/enums";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { DAY_LABELS_JA, getSundayUTC } from "@shared/lib/date";

/** 週の開始日（日曜）から終了日（土曜）を計算 */
function getSaturdayUTC(sunday: Date): Date {
  const saturday = new Date(sunday);
  saturday.setUTCDate(saturday.getUTCDate() + 6);
  saturday.setUTCHours(0, 0, 0, 0);
  return saturday;
}

/** 週の終了境界（土曜 23:59:59.999 UTC）— DB クエリ用 */
function getWeekEndBoundaryUTC(sunday: Date): Date {
  const end = new Date(sunday);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
}

/** Date → "YYYY-MM-DD"（UTC） */
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 週次サマリーを集計（aggregate + DOW raw で activeDays を算出） */
async function aggregateWeekSummary(userId: string, weekStart: Date, weekEnd: Date) {
  const [agg, activeDaysRow] = await Promise.all([
    prisma.timeEntry.aggregate({
      where: {
        userId,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: weekStart, lte: weekEnd },
      },
      _count: { _all: true },
      _sum: { durationMinutes: true },
    }),
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT EXTRACT(DOW FROM "started_at"))::bigint AS count
      FROM "time_entries"
      WHERE "user_id" = ${userId}::uuid
        AND "session_type"::text = 'pomodoro'
        AND "completed" = true
        AND "started_at" >= ${weekStart}
        AND "started_at" <= ${weekEnd}
    `,
  ]);
  const pomodoroCount = agg._count._all;
  const totalMinutes = agg._sum.durationMinutes ?? 0;
  const activeDays = Number(activeDaysRow[0]?.count ?? 0);
  return {
    pomodoroCount,
    totalMinutes,
    activeDays,
    avgPomodorosPerDay: activeDays > 0 ? Math.round((pomodoroCount / activeDays) * 10) / 10 : 0,
    avgMinutesPerDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
  };
}

type TimeOfDaySlot = "morning" | "afternoon" | "evening" | "night";

type WeekStatsBundle = {
  summary: {
    pomodoroCount: number;
    totalMinutes: number;
    activeDays: number;
    avgPomodorosPerDay: number;
    avgMinutesPerDay: number;
  };
  byDayOfWeek: { day: string; count: number }[];
  byGoal: {
    goalName: string;
    goalColor: string | null;
    pomodoroCount: number;
    totalMinutes: number;
  }[];
  byFocusLevel: { level: "high" | "medium" | "low"; count: number; percentage: number }[];
  interruptionStats: {
    completedCount: number;
    interruptedCount: number;
    interruptionRate: number;
    byReason: { reason: string; count: number }[];
  };
  byTimeOfDay: { slot: TimeOfDaySlot; count: number; percentage: number }[];
  maxStreak: number;
};

/** 詳細統計を DB 側集計（曜日別 / ゴール別 / 集中度 / 中断統計）— すべて並列 */
async function aggregateWeekStats(
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeekStatsBundle> {
  const [
    summary,
    interruptedCount,
    byDayRaw,
    byGoalRaw,
    byFocusGroup,
    byReasonGroup,
    byTimeOfDayRaw,
  ] = await Promise.all([
    aggregateWeekSummary(userId, weekStart, weekEnd),
    prisma.timeEntry.count({
      where: {
        userId,
        sessionType: "pomodoro",
        completed: false,
        startedAt: { gte: weekStart, lte: weekEnd },
      },
    }),
    prisma.$queryRaw<{ day: number; count: bigint }[]>`
      SELECT EXTRACT(DOW FROM "started_at")::int AS day, COUNT(*)::bigint AS count
      FROM "time_entries"
      WHERE "user_id" = ${userId}::uuid
        AND "session_type"::text = 'pomodoro'
        AND "completed" = true
        AND "started_at" >= ${weekStart}
        AND "started_at" <= ${weekEnd}
      GROUP BY day
    `,
    prisma.$queryRaw<
      { goal_name: string | null; goal_color: string | null; count: bigint; minutes: bigint }[]
    >`
      SELECT g."name" AS goal_name, g."color" AS goal_color,
             COUNT(te.*)::bigint AS count,
             SUM(te."duration_minutes")::bigint AS minutes
      FROM "time_entries" te
      JOIN "tasks" t ON t."id" = te."task_id"
      LEFT JOIN "goals" g ON g."id" = t."goal_id"
      WHERE te."user_id" = ${userId}::uuid
        AND te."session_type"::text = 'pomodoro'
        AND te."completed" = true
        AND te."started_at" >= ${weekStart}
        AND te."started_at" <= ${weekEnd}
      GROUP BY g."name", g."color"
      ORDER BY count DESC
    `,
    prisma.timeEntry.groupBy({
      by: ["focusLevel"],
      where: {
        userId,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: weekStart, lte: weekEnd },
        focusLevel: { not: null },
      },
      _count: { _all: true },
    }),
    prisma.timeEntry.groupBy({
      by: ["interruptionReason"],
      where: {
        userId,
        sessionType: "pomodoro",
        completed: false,
        startedAt: { gte: weekStart, lte: weekEnd },
      },
      _count: { _all: true },
    }),
    prisma.$queryRaw<{ slot: string; count: bigint }[]>`
      SELECT
        CASE
          WHEN EXTRACT(HOUR FROM "started_at" AT TIME ZONE 'Asia/Tokyo')::int BETWEEN 6 AND 11 THEN 'morning'
          WHEN EXTRACT(HOUR FROM "started_at" AT TIME ZONE 'Asia/Tokyo')::int BETWEEN 12 AND 17 THEN 'afternoon'
          WHEN EXTRACT(HOUR FROM "started_at" AT TIME ZONE 'Asia/Tokyo')::int BETWEEN 18 AND 23 THEN 'evening'
          ELSE 'night'
        END AS slot,
        COUNT(*)::bigint AS count
      FROM "time_entries"
      WHERE "user_id" = ${userId}::uuid
        AND "session_type"::text = 'pomodoro'
        AND "completed" = true
        AND "started_at" >= ${weekStart}
        AND "started_at" <= ${weekEnd}
      GROUP BY slot
    `,
  ]);

  // 曜日別（日〜土の順に埋める）
  const dayCountMap = new Map<number, number>();
  for (const row of byDayRaw) dayCountMap.set(row.day, Number(row.count));
  const byDayOfWeek = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    day: DAY_LABELS_JA[d] ?? "",
    count: dayCountMap.get(d) ?? 0,
  }));

  // ゴール別
  const byGoal = byGoalRaw.map((g) => ({
    goalName: g.goal_name ?? "未分類",
    goalColor: g.goal_color,
    pomodoroCount: Number(g.count),
    totalMinutes: Number(g.minutes),
  }));

  // 集中度（high/medium/low の固定順 + パーセンテージ）
  const focusCountMap = new Map<FocusLevel, number>();
  for (const row of byFocusGroup) {
    if (row.focusLevel) focusCountMap.set(row.focusLevel, row._count._all);
  }
  const focusTotal = Array.from(focusCountMap.values()).reduce((s, c) => s + c, 0);
  const byFocusLevel = (["high", "medium", "low"] as const).map((level) => {
    const count = focusCountMap.get(level) ?? 0;
    return {
      level,
      count,
      percentage: focusTotal > 0 ? Math.round((count / focusTotal) * 100) : 0,
    };
  });

  // 中断統計
  const completedCount = summary.pomodoroCount;
  const totalSessions = completedCount + interruptedCount;
  const interruptionRate =
    totalSessions > 0 ? Math.round((interruptedCount / totalSessions) * 100) : 0;
  const reasonCountMap = new Map<InterruptionReason | "other", number>();
  for (const row of byReasonGroup) {
    const reason = row.interruptionReason ?? "other";
    reasonCountMap.set(reason, row._count._all);
  }
  const byReason = Array.from(reasonCountMap.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  // 時間帯別（4 スロット固定順 + パーセント）
  const slotCountMap = new Map<TimeOfDaySlot, number>();
  for (const row of byTimeOfDayRaw) {
    slotCountMap.set(row.slot as TimeOfDaySlot, Number(row.count));
  }
  const timeOfDayTotal = Array.from(slotCountMap.values()).reduce((s, c) => s + c, 0);
  const byTimeOfDay = (["morning", "afternoon", "evening", "night"] as const).map((slot) => {
    const count = slotCountMap.get(slot) ?? 0;
    return {
      slot,
      count,
      percentage: timeOfDayTotal > 0 ? Math.round((count / timeOfDayTotal) * 100) : 0,
    };
  });

  // 最長連続稼働日数（日〜土 の連続でカウント >0 が何日続いたか）
  const maxStreak = (() => {
    let max = 0;
    let cur = 0;
    for (const d of byDayOfWeek) {
      if (d.count > 0) {
        cur += 1;
        if (cur > max) max = cur;
      } else {
        cur = 0;
      }
    }
    return max;
  })();

  return {
    summary,
    byDayOfWeek,
    byGoal,
    byFocusLevel,
    interruptionStats: { completedCount, interruptedCount, interruptionRate, byReason },
    byTimeOfDay,
    maxStreak,
  };
}

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const currentWeekStart = getSundayUTC(new Date());

    // start クエリパラメータで対象週を決定
    // 省略時は「直前の完結した週」（今週の1つ前）をデフォルトにする
    const { searchParams } = new URL(req.url);
    const startParam = searchParams.get("start");

    let targetWeekStart: Date;
    if (startParam) {
      targetWeekStart = new Date(`${startParam}T00:00:00.000Z`);
    } else {
      const prevWeekStart = new Date(currentWeekStart);
      prevWeekStart.setUTCDate(prevWeekStart.getUTCDate() - 7);
      targetWeekStart = prevWeekStart;
    }

    const targetSaturday = getSaturdayUTC(targetWeekStart);
    const targetWeekEndBoundary = getWeekEndBoundaryUTC(targetWeekStart);

    // --- 前週範囲を先に確定 ---
    const prevWeekStart = new Date(targetWeekStart);
    prevWeekStart.setUTCDate(prevWeekStart.getUTCDate() - 7);
    const prevWeekEndBoundary = getWeekEndBoundaryUTC(prevWeekStart);

    // --- 互いに依存しない 4 クエリを並列実行（うち aggregateWeekStats は内部でも並列） ---
    const [oldestEntry, weekStats, prevWeekSummaryRaw, weeklyReview] = await Promise.all([
      prisma.timeEntry.findFirst({
        where: { userId: user.id, sessionType: "pomodoro" },
        orderBy: { startedAt: "asc" },
        select: { startedAt: true },
      }),
      aggregateWeekStats(user.id, targetWeekStart, targetWeekEndBoundary),
      aggregateWeekSummary(user.id, prevWeekStart, prevWeekEndBoundary),
      prisma.weeklyReview.findUnique({
        where: {
          userId_weekStartDate: { userId: user.id, weekStartDate: targetWeekStart },
        },
        select: { nextAction: true, memo: true, goalSnapshot: true },
      }),
    ]);

    // TimeEntry がなければデータなし
    if (!oldestEntry) {
      return successResponse({
        review: null,
        stats: null,
        navigation: { prevWeekStart: null, nextWeekStart: null },
      });
    }

    const oldestWeekStart = getSundayUTC(new Date(oldestEntry.startedAt));

    const prevWeekSummary = prevWeekSummaryRaw.pomodoroCount > 0 ? prevWeekSummaryRaw : null;

    // --- ナビゲーション（最古の週〜前週の範囲で移動可能、今週は未完結なので除外） ---
    const nextWeekNav = new Date(targetWeekStart);
    nextWeekNav.setUTCDate(nextWeekNav.getUTCDate() + 7);

    const hasPrev = prevWeekStart.getTime() >= oldestWeekStart.getTime();
    const hasNext = nextWeekNav.getTime() < currentWeekStart.getTime();

    return successResponse({
      review: {
        weekStartDate: toDateStr(targetWeekStart),
        weekEndDate: toDateStr(targetSaturday),
        pomodoroCount: weekStats.summary.pomodoroCount,
        totalMinutes: weekStats.summary.totalMinutes,
        goalSnapshot: weeklyReview?.goalSnapshot ?? null,
        summary: weekStats.summary,
        reflectionNote: weeklyReview
          ? {
              nextAction: weeklyReview.nextAction,
              memo: weeklyReview.memo,
            }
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
      navigation: {
        prevWeekStart: hasPrev ? toDateStr(prevWeekStart) : null,
        nextWeekStart: hasNext ? toDateStr(nextWeekNav) : null,
      },
    });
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
    const noteData: Record<string, string | null> = {
      nextAction: parsed.nextAction ?? null,
      memo: parsed.memo ?? null,
    };

    const review = await prisma.weeklyReview.upsert({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: weekStart },
      },
      update: noteData,
      create: {
        userId: user.id,
        weekStartDate: weekStart,
        ...noteData,
      },
      select: { nextAction: true, memo: true },
    });

    return successResponse(review);
  } catch (error) {
    return handleApiError(error);
  }
}

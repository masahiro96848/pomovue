import type { PrismaClient } from "@/generated/prisma/client";

import { DAY_LABELS_JA } from "@shared/lib/date";

import { aggregateWeekSummary, type WeekSummary } from "./aggregate-week-summary";

import type { FocusLevel, InterruptionReason } from "@/generated/prisma/enums";

export type TimeOfDaySlot = "morning" | "afternoon" | "evening" | "night";

export type WeekStats = {
  summary: WeekSummary;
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

/** 曜日カウント配列から最長連続稼働日数を計算する（日〜土の固定順での走査） */
const computeMaxStreak = (byDayOfWeek: { count: number }[]): number => {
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
};

/**
 * 週次詳細統計を集計する（曜日別 / ゴール別 / 集中度 / 中断統計 / 時間帯別）。
 * 7 つのクエリを Promise.all で並列実行し、各 Map / 配列の整形を JS 側で実施。
 */
export const aggregateWeekStats = async (
  prisma: PrismaClient,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeekStats> => {
  const [
    summary,
    interruptedCount,
    byDayRaw,
    byGoalRaw,
    byFocusGroup,
    byReasonGroup,
    byTimeOfDayRaw,
  ] = await Promise.all([
    aggregateWeekSummary(prisma, userId, weekStart, weekEnd),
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

  // 最長連続稼働日数（日〜土 の連続）
  const maxStreak = computeMaxStreak(byDayOfWeek);

  return {
    summary,
    byDayOfWeek,
    byGoal,
    byFocusLevel,
    interruptionStats: { completedCount, interruptedCount, interruptionRate, byReason },
    byTimeOfDay,
    maxStreak,
  };
};

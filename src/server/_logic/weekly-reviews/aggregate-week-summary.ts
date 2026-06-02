import { and, eq, gte, lte } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type WeekSummary = {
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPomodorosPerDay: number;
  avgMinutesPerDay: number;
};

type SummaryEntry = { startedAt: Date; durationMinutes: number };

// 完了ポモドーロ配列から週次サマリーを算出する純粋関数。
// activeDays は曜日（UTC）の種類数 = 週内のアクティブ日数（週窓は連続7日なので一致する）。
export const computeWeekSummary = (entries: SummaryEntry[]): WeekSummary => {
  const pomodoroCount = entries.length;
  const totalMinutes = entries.reduce((sum, e) => sum + e.durationMinutes, 0);
  const activeDays = new Set(entries.map((e) => e.startedAt.getUTCDay())).size;

  return {
    pomodoroCount,
    totalMinutes,
    activeDays,
    avgPomodorosPerDay: activeDays > 0 ? Math.round((pomodoroCount / activeDays) * 10) / 10 : 0,
    avgMinutesPerDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
  };
};

// 指定週の完了ポモドーロを取得してサマリーを集計する。
export const aggregateWeekSummary = async (
  db: Db,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeekSummary> => {
  const rows = await db
    .select({ startedAt: timeEntries.startedAt, durationMinutes: timeEntries.durationMinutes })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        eq(timeEntries.completed, true),
        gte(timeEntries.startedAt, weekStart),
        lte(timeEntries.startedAt, weekEnd),
      ),
    );

  return computeWeekSummary(rows);
};

import { and, eq } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { toDateStringJST } from "@shared/lib/date";

import type { Db } from "@server/types";

export type DayCount = {
  day: string; // "YYYY-MM-DD" (JST)
  count: number;
};

export type DailyPomodoroStats = {
  /** JST 日別カウント（日付昇順）。bestDay / streak / activeDays の共通入力。 */
  days: DayCount[];
  /** 完了ポモドーロの総数（全期間） */
  totalPomodoros: number;
  /** 完了ポモドーロの合計作業分（全期間） */
  totalMinutes: number;
};

/**
 * 完了ポモドーロを 1 クエリで取得し、JST 日別カウントと全期間の総数・合計分を同時に集計する。
 *
 * 以前は件数集計（fetchCompletedTotals）と日別集計を別クエリにしており、同一の行集合を
 * 2 回フルスキャンしていた。同じ行を読むため 1 クエリに統合し、読み取り行数を半減させる。
 *
 * SQLite はタイムゾーン集計ができないため startedAt を取得して JS 側でバケットする。
 */
export const fetchDailyPomodoroStats = async (
  db: Db,
  userId: string,
): Promise<DailyPomodoroStats> => {
  const rows = await db
    .select({
      startedAt: timeEntries.startedAt,
      durationMinutes: timeEntries.durationMinutes,
    })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        eq(timeEntries.completed, true),
      ),
    );

  const counts = new Map<string, number>();
  let totalPomodoros = 0;
  let totalMinutes = 0;
  for (const { startedAt, durationMinutes } of rows) {
    const day = toDateStringJST(startedAt);
    counts.set(day, (counts.get(day) ?? 0) + 1);
    totalPomodoros += 1;
    totalMinutes += durationMinutes;
  }

  const days = [...counts.entries()]
    .map(([day, count]) => ({ day, count }))
    .sort((a, b) => a.day.localeCompare(b.day));

  return { days, totalPomodoros, totalMinutes };
};

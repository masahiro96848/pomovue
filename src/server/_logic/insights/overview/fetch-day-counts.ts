import { and, eq } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { toDateStringJST } from "@shared/lib/date";

import type { Db } from "@server/types";

export type DayCount = {
  day: string; // "YYYY-MM-DD" (JST)
  count: number;
};

/**
 * 完了ポモドーロを JST 日別に集計する（全期間・日付昇順）。
 * activeDays / bestDay / streak 計算の共通入力となる。
 *
 * SQLite はタイムゾーン集計ができないため startedAt を取得して JS 側でバケットする。
 */
export const fetchDayCounts = async (db: Db, userId: string): Promise<DayCount[]> => {
  const rows = await db
    .select({ startedAt: timeEntries.startedAt })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        eq(timeEntries.completed, true),
      ),
    );

  const counts = new Map<string, number>();
  for (const { startedAt } of rows) {
    const day = toDateStringJST(startedAt);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([day, count]) => ({ day, count }))
    .sort((a, b) => a.day.localeCompare(b.day));
};

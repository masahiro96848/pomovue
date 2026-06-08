import { and, eq, sql } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type CompletedTotals = {
  totalPomodoros: number;
  totalMinutes: number;
};

// 完了ポモドーロの全期間サマリー（件数・合計分）を 1 クエリで集計する。
export const fetchCompletedTotals = async (db: Db, userId: string): Promise<CompletedTotals> => {
  const [row] = await db
    .select({
      totalPomodoros: sql<number>`count(*)`,
      totalMinutes: sql<number>`coalesce(sum(${timeEntries.durationMinutes}), 0)`,
    })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        eq(timeEntries.completed, true),
      ),
    );

  return {
    totalPomodoros: Number(row?.totalPomodoros ?? 0),
    totalMinutes: Number(row?.totalMinutes ?? 0),
  };
};

import { and, eq, gte, sql } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import type { Db } from "@server/types";

/**
 * 今月の完了ポモドーロ数を取得する（JST 月初〜現在）。
 * 月初の Date は呼び出し側で UTC 表現として渡す。
 */
export const fetchThisMonthCount = async (
  db: Db,
  userId: string,
  monthStartUTC: Date,
): Promise<number> => {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        eq(timeEntries.completed, true),
        gte(timeEntries.startedAt, monthStartUTC),
      ),
    );

  return Number(row?.count ?? 0);
};

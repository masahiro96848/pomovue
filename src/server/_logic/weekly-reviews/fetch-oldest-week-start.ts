import { and, asc, eq } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { getSundayUTC } from "@shared/lib/date";

import type { Db } from "@server/types";

// 最古のポモドーロ TimeEntry が属する週の開始日（日曜 UTC）を返す。
// TimeEntry が 1 件も無ければ null（オンボーディング前ユーザー等）。過去週ナビ境界の計算に使う。
export const fetchOldestWeekStart = async (db: Db, userId: string): Promise<Date | null> => {
  const rows = await db
    .select({ startedAt: timeEntries.startedAt })
    .from(timeEntries)
    .where(and(eq(timeEntries.userId, userId), eq(timeEntries.sessionType, "pomodoro")))
    .orderBy(asc(timeEntries.startedAt))
    .limit(1);

  const oldest = rows[0];
  if (!oldest) return null;
  return getSundayUTC(oldest.startedAt);
};

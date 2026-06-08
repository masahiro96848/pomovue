import { and, desc, eq, gte, lte } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import type { TimeEntry } from "@external/db/drizzle";
import type { Db } from "@server/types";
import type { TimeEntryFilters } from "../types";

// ユーザーのタイムエントリ一覧。taskId / sessionType / completed / 期間で絞り込み、開始時刻の降順で返す。
export const fetchTimeEntriesByUser = async (
  db: Db,
  userId: string,
  filters: TimeEntryFilters = {},
): Promise<TimeEntry[]> => {
  const conditions = [eq(timeEntries.userId, userId)];
  if (filters.taskId) conditions.push(eq(timeEntries.taskId, filters.taskId));
  if (filters.sessionType) conditions.push(eq(timeEntries.sessionType, filters.sessionType));
  if (filters.completed !== undefined)
    conditions.push(eq(timeEntries.completed, filters.completed));
  if (filters.from) conditions.push(gte(timeEntries.startedAt, new Date(filters.from)));
  if (filters.to) conditions.push(lte(timeEntries.startedAt, new Date(filters.to)));

  return db
    .select()
    .from(timeEntries)
    .where(and(...conditions))
    .orderBy(desc(timeEntries.startedAt));
};

import { and, eq, gte, lt } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { toDateStringJST } from "@shared/lib/date";

import type { Db } from "@server/types";

export type ThisWeekStats = {
  /** 今週の完了ポモドーロ数 */
  completedCount: number;
  /** 今週の作業時間（完了 + 中断、durationMinutes 合計） */
  totalMinutes: number;
  /** 今週の活動日数（JST 日別 distinct、完了 + 中断含む） */
  activeDays: number;
};

/**
 * 今週の集計を 1 クエリ + JS 集計で取得する。
 * - completedCount: 完了のみカウント
 * - totalMinutes: 完了 + 中断の作業時間（中断分も学習時間として含める）
 * - activeDays: 完了 + 中断の JST 日別 distinct
 */
export const fetchThisWeekStats = async (
  db: Db,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<ThisWeekStats> => {
  const rows = await db
    .select({
      startedAt: timeEntries.startedAt,
      durationMinutes: timeEntries.durationMinutes,
      completed: timeEntries.completed,
    })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        gte(timeEntries.startedAt, weekStart),
        lt(timeEntries.startedAt, weekEnd),
      ),
    );

  let completedCount = 0;
  let totalMinutes = 0;
  const days = new Set<string>();
  for (const row of rows) {
    if (row.completed) completedCount += 1;
    totalMinutes += row.durationMinutes;
    days.add(toDateStringJST(row.startedAt));
  }

  return { completedCount, totalMinutes, activeDays: days.size };
};

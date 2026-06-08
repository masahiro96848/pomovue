import { and, eq } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { toDateStringJST } from "@shared/lib/date";

import type { Db } from "@server/types";

/**
 * 完了ポモドーロの活動日（JST・重複なし・降順）を最大 limit 件返す。
 * ストリーク計算には「実施日のリスト」だけが必要なため、JST 日別 distinct に潰す。
 *
 * SQLite はタイムゾーン集計ができないため startedAt を取得して JS 側でバケットする。
 *
 * @param db - Drizzle Client（注入）
 * @param userId - 対象ユーザー ID
 * @param limit - 取得する最大日数
 */
export const fetchActiveDays = async (db: Db, userId: string, limit: number): Promise<string[]> => {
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

  const days = new Set<string>();
  for (const { startedAt } of rows) {
    days.add(toDateStringJST(startedAt));
  }

  return [...days].sort((a, b) => b.localeCompare(a)).slice(0, limit);
};

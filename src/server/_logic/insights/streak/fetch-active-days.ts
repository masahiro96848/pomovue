import { and, eq, gte } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { toDateStringJST } from "@shared/lib/date";

import type { Db } from "@server/types";

/**
 * 完了ポモドーロの活動日（JST・重複なし・降順）を from 以降に限定して返す。
 * ストリーク計算には「実施日のリスト」だけが必要なため、JST 日別 distinct に潰す。
 *
 * from で下限を切ることで covering index (userId, sessionType, completed, startedAt) の
 * レンジシークになり、全期間スキャン（履歴量に比例した rows read）を避ける。現在のストリーク
 * 判定には直近の連続日だけが必要なため、from は呼び出し側が十分な遡及窓（例: 直近 365 日）で渡す。
 *
 * SQLite はタイムゾーン集計ができないため startedAt を取得して JS 側でバケットする。
 *
 * @param db - Drizzle Client（注入）
 * @param userId - 対象ユーザー ID
 * @param from - 取得対象の下限（包含）。これより前の活動日は集計しない
 */
export const fetchActiveDays = async (db: Db, userId: string, from: Date): Promise<string[]> => {
  const rows = await db
    .select({ startedAt: timeEntries.startedAt })
    .from(timeEntries)
    .where(
      and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.sessionType, "pomodoro"),
        eq(timeEntries.completed, true),
        gte(timeEntries.startedAt, from),
      ),
    );

  const days = new Set<string>();
  for (const { startedAt } of rows) {
    days.add(toDateStringJST(startedAt));
  }

  return [...days].sort((a, b) => b.localeCompare(a));
};

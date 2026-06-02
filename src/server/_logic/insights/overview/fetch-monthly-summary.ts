import { and, eq, gte } from "drizzle-orm";

import { timeEntries } from "@external/db/drizzle";

import { toDateStringJST } from "@shared/lib/date";

import type { Db } from "@server/types";

export type MonthlySummary = {
  /** "YYYY-MM" 形式 */
  month: string;
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPerDay: number;
};

type MonthBucket = {
  pomodoroCount: number; // 完了のみ
  totalMinutes: number; // 完了 + 中断
  days: Set<string>; // 完了 + 中断の JST 日
};

/**
 * 直近 N ヶ月の月別サマリーを取得する（JST 基準、新しい順）。
 *
 * pomodoroCount は完了のみ、totalMinutes / activeDays は完了 + 中断を含む。
 * SQLite はタイムゾーン集計ができないため JS 側で月バケットする。
 */
export const fetchMonthlySummary = async (
  db: Db,
  userId: string,
  fromMonthUTC: Date,
  limit: number,
): Promise<MonthlySummary[]> => {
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
        gte(timeEntries.startedAt, fromMonthUTC),
      ),
    );

  const buckets = new Map<string, MonthBucket>();
  for (const row of rows) {
    const day = toDateStringJST(row.startedAt);
    const month = day.slice(0, 7);
    const bucket = buckets.get(month) ?? {
      pomodoroCount: 0,
      totalMinutes: 0,
      days: new Set<string>(),
    };
    if (row.completed) bucket.pomodoroCount += 1;
    bucket.totalMinutes += row.durationMinutes;
    bucket.days.add(day);
    buckets.set(month, bucket);
  }

  return [...buckets.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, limit)
    .map(([month, bucket]) => {
      const activeDays = bucket.days.size;
      return {
        month,
        pomodoroCount: bucket.pomodoroCount,
        totalMinutes: bucket.totalMinutes,
        activeDays,
        avgPerDay: activeDays > 0 ? Math.round((bucket.pomodoroCount / activeDays) * 10) / 10 : 0,
      };
    });
};

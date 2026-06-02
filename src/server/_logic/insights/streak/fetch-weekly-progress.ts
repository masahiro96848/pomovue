import { and, eq, gte, lt, sql } from "drizzle-orm";

import { user } from "@external/auth/schema";
import { timeEntries } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type WeeklyProgress = {
  completed: number;
  goal: number;
};

/**
 * 週の完了ポモドーロ数と週間目標を取得して進捗オブジェクトを返す。
 * 週間目標が未設定（null）の場合は null を返す。
 *
 * @param db - Drizzle Client（注入）
 * @param userId - 対象ユーザー ID
 * @param weekStart - 週の開始日時（包含）
 * @param weekEnd - 週の終了日時（排他）
 */
export const fetchWeeklyProgress = async (
  db: Db,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeeklyProgress | null> => {
  const [userRows, countRows] = await Promise.all([
    db
      .select({ weeklyPomodoroGoal: user.weeklyPomodoroGoal })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1),
    db
      .select({ count: sql<number>`count(*)` })
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.userId, userId),
          eq(timeEntries.sessionType, "pomodoro"),
          eq(timeEntries.completed, true),
          gte(timeEntries.startedAt, weekStart),
          lt(timeEntries.startedAt, weekEnd),
        ),
      ),
  ]);

  const goal = userRows[0]?.weeklyPomodoroGoal;
  if (goal == null) return null;
  return { completed: Number(countRows[0]?.count ?? 0), goal };
};

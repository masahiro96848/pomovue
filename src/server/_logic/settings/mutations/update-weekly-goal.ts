import { eq } from "drizzle-orm";

import { user } from "@external/auth/schema";
import { weeklyReviews } from "@external/db/drizzle";
import { getSundayUTC, toDateStringUTC } from "@shared/lib/date";

import type { Db } from "@server/types";
import type { UpdateWeeklyGoalInput, WeeklyGoalResult } from "../types";

// 週間ポモドーロ目標を更新する。
// next_week: ユーザー設定のみ更新（来週から反映）。
// this_week: ユーザー設定の更新と今週の週次レビュー goalSnapshot 反映を batch で一括実行。
export const updateWeeklyGoal = async (
  db: Db,
  userId: string,
  input: UpdateWeeklyGoalInput,
): Promise<WeeklyGoalResult> => {
  const { weeklyPomodoroGoal, applyFrom } = input;

  if (applyFrom === "next_week") {
    await db
      .update(user)
      .set({ weeklyPomodoroGoal, updatedAt: new Date() })
      .where(eq(user.id, userId));

    return { weeklyPomodoroGoal, applyFrom };
  }

  const weekStartDate = toDateStringUTC(getSundayUTC(new Date()));
  await db.batch([
    db.update(user).set({ weeklyPomodoroGoal, updatedAt: new Date() }).where(eq(user.id, userId)),
    db
      .insert(weeklyReviews)
      .values({ userId, weekStartDate, goalSnapshot: weeklyPomodoroGoal })
      .onConflictDoUpdate({
        target: [weeklyReviews.userId, weeklyReviews.weekStartDate],
        set: { goalSnapshot: weeklyPomodoroGoal, updatedAt: new Date() },
      }),
  ]);

  return { weeklyPomodoroGoal, applyFrom };
};

import { and, eq } from "drizzle-orm";

import { weeklyReviews } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type ReviewNotes = {
  nextAction: string | null;
  memo: string | null;
  goalSnapshot: number | null;
};

// 指定週（"YYYY-MM-DD"）の本人レビューのメモ・ゴールスナップショットを取得。未保存なら null。
export const fetchReviewNotes = async (
  db: Db,
  userId: string,
  weekStartDate: string,
): Promise<ReviewNotes | null> => {
  const rows = await db
    .select({
      nextAction: weeklyReviews.nextAction,
      memo: weeklyReviews.memo,
      goalSnapshot: weeklyReviews.goalSnapshot,
    })
    .from(weeklyReviews)
    .where(and(eq(weeklyReviews.userId, userId), eq(weeklyReviews.weekStartDate, weekStartDate)))
    .limit(1);

  return rows[0] ?? null;
};

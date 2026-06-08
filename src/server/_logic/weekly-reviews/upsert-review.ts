import { weeklyReviews } from "@external/db/drizzle";

import type { Db } from "@server/types";

export type ReviewNoteUpdate = {
  nextAction: string | null;
  memo: string | null;
};

export type ReviewNote = {
  nextAction: string | null;
  memo: string | null;
};

// 週次レビューのメモ・ネクストアクションを upsert する。
// (userId, weekStartDate) が一意。weekStartDate は "YYYY-MM-DD" 文字列。
export const upsertReviewNotes = async (
  db: Db,
  userId: string,
  weekStartDate: string,
  note: ReviewNoteUpdate,
): Promise<ReviewNote> => {
  const rows = await db
    .insert(weeklyReviews)
    .values({ userId, weekStartDate, nextAction: note.nextAction, memo: note.memo })
    .onConflictDoUpdate({
      target: [weeklyReviews.userId, weeklyReviews.weekStartDate],
      set: { nextAction: note.nextAction, memo: note.memo, updatedAt: new Date() },
    })
    .returning({ nextAction: weeklyReviews.nextAction, memo: weeklyReviews.memo });

  // returning は常に 1 行返す
  return rows[0] ?? { nextAction: note.nextAction, memo: note.memo };
};

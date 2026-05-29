import type { PrismaClient } from "@/generated/prisma/client";

export type ReviewNoteUpdate = {
  nextAction: string | null;
  memo: string | null;
};

export type ReviewNote = {
  nextAction: string | null;
  memo: string | null;
};

/**
 * 週次レビューのメモ・ネクストアクションを upsert する。
 * 既存レコードがあれば update、無ければ create。
 */
export const upsertReviewNotes = async (
  prisma: PrismaClient,
  userId: string,
  weekStart: Date,
  note: ReviewNoteUpdate,
): Promise<ReviewNote> => {
  return prisma.weeklyReview.upsert({
    where: {
      userId_weekStartDate: { userId, weekStartDate: weekStart },
    },
    update: note,
    create: {
      userId,
      weekStartDate: weekStart,
      ...note,
    },
    select: { nextAction: true, memo: true },
  });
};

import type { PrismaClient } from "@/generated/prisma/client";

export type CompletedTotals = {
  totalPomodoros: number;
  totalMinutes: number;
};

/**
 * 完了ポモドーロの全期間サマリーを取得する。
 * COUNT と SUM を 1 クエリで集計（aggregate）。
 */
export const fetchCompletedTotals = async (
  prisma: PrismaClient,
  userId: string,
): Promise<CompletedTotals> => {
  const result = await prisma.timeEntry.aggregate({
    where: { userId, sessionType: "pomodoro", completed: true },
    _count: { _all: true },
    _sum: { durationMinutes: true },
  });
  return {
    totalPomodoros: result._count._all,
    totalMinutes: result._sum.durationMinutes ?? 0,
  };
};

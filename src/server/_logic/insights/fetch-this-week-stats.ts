import type { PrismaClient } from "@/generated/prisma/client";

export type ThisWeekStats = {
  /** 今週の完了ポモドーロ数 */
  completedCount: number;
  /** 今週の作業時間（完了 + 中断、durationMinutes 合計） */
  totalMinutes: number;
  /** 今週の活動日数（JST 日別 distinct、完了 + 中断含む） */
  activeDays: number;
};

/**
 * 今週の集計を 3 クエリ並列で取得する。
 * - completedCount: 完了のみカウント
 * - totalMinutes: 完了 + 中断の作業時間（中断分も学習時間として含める）
 * - activeDays: 完了 + 中断の JST 日別 distinct
 */
export const fetchThisWeekStats = async (
  prisma: PrismaClient,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<ThisWeekStats> => {
  const [completed, totals, activeDaysRows] = await Promise.all([
    prisma.timeEntry.count({
      where: {
        userId,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: weekStart, lt: weekEnd },
      },
    }),
    prisma.timeEntry.aggregate({
      where: {
        userId,
        sessionType: "pomodoro",
        startedAt: { gte: weekStart, lt: weekEnd },
      },
      _sum: { durationMinutes: true },
    }),
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT DATE("started_at" AT TIME ZONE 'Asia/Tokyo'))::bigint AS count
      FROM "time_entries"
      WHERE "user_id" = ${userId}::uuid
        AND "session_type"::text = 'pomodoro'
        AND "started_at" >= ${weekStart}
        AND "started_at" < ${weekEnd}
    `,
  ]);

  return {
    completedCount: completed,
    totalMinutes: totals._sum.durationMinutes ?? 0,
    activeDays: Number(activeDaysRows[0]?.count ?? 0),
  };
};

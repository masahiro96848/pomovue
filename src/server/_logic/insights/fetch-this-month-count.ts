import type { PrismaClient } from "@/generated/prisma/client";

/**
 * 今月の完了ポモドーロ数を取得する（JST 月初〜現在）。
 * 月初の Date は呼び出し側で UTC 表現として渡す。
 */
export const fetchThisMonthCount = async (
  prisma: PrismaClient,
  userId: string,
  monthStartUTC: Date,
): Promise<number> => {
  return prisma.timeEntry.count({
    where: {
      userId,
      sessionType: "pomodoro",
      completed: true,
      startedAt: { gte: monthStartUTC },
    },
  });
};

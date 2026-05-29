import type { PrismaClient } from "@/generated/prisma/client";

import { getSundayUTC } from "@shared/lib/date";

/**
 * 最古のポモドーロ TimeEntry が属する週の開始日（日曜 UTC）を返す。
 * TimeEntry が 1 件も無ければ null（オンボーディング前ユーザー等）。
 *
 * 過去週ナビゲーション境界の計算に使用する。
 */
export const fetchOldestWeekStart = async (
  prisma: PrismaClient,
  userId: string,
): Promise<Date | null> => {
  const oldest = await prisma.timeEntry.findFirst({
    where: { userId, sessionType: "pomodoro" },
    orderBy: { startedAt: "asc" },
    select: { startedAt: true },
  });
  if (!oldest) return null;
  return getSundayUTC(new Date(oldest.startedAt));
};

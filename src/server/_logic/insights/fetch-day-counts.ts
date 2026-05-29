import type { PrismaClient } from "@/generated/prisma/client";

export type DayCount = {
  day: string; // "YYYY-MM-DD" (JST)
  count: number;
};

/**
 * 完了ポモドーロを JST 日別にグループ化した件数を取得する。
 * activeDays / bestDay / streak 計算の共通入力となる。
 *
 * 全期間を返すため呼び出し側で必要な切り出し（最新 N 日など）を行う想定。
 * 集計済みの 1 行 1 日のため、TimeEntry 全件 SELECT より転送量が小さい。
 */
export const fetchDayCounts = async (prisma: PrismaClient, userId: string): Promise<DayCount[]> => {
  const rows = await prisma.$queryRaw<{ day: string; count: bigint }[]>`
    SELECT
      TO_CHAR(DATE("started_at" AT TIME ZONE 'Asia/Tokyo'), 'YYYY-MM-DD') AS day,
      COUNT(*)::bigint AS count
    FROM "time_entries"
    WHERE "user_id" = ${userId}::uuid
      AND "session_type"::text = 'pomodoro'
      AND "completed" = true
    GROUP BY day
  `;
  return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
};

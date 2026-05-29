import type { PrismaClient } from "@/generated/prisma/client";

export type WeekSummary = {
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPomodorosPerDay: number;
  avgMinutesPerDay: number;
};

/**
 * 週次サマリーを集計する。
 * - aggregate で COUNT + SUM を 1 クエリ
 * - $queryRaw で DISTINCT EXTRACT(DOW FROM ...) によりアクティブ曜日数を取得
 * 2 クエリを Promise.all で並列実行する。
 */
export const aggregateWeekSummary = async (
  prisma: PrismaClient,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeekSummary> => {
  const [agg, activeDaysRow] = await Promise.all([
    prisma.timeEntry.aggregate({
      where: {
        userId,
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: weekStart, lte: weekEnd },
      },
      _count: { _all: true },
      _sum: { durationMinutes: true },
    }),
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT EXTRACT(DOW FROM "started_at"))::bigint AS count
      FROM "time_entries"
      WHERE "user_id" = ${userId}::uuid
        AND "session_type"::text = 'pomodoro'
        AND "completed" = true
        AND "started_at" >= ${weekStart}
        AND "started_at" <= ${weekEnd}
    `,
  ]);

  const pomodoroCount = agg._count._all;
  const totalMinutes = agg._sum.durationMinutes ?? 0;
  const activeDays = Number(activeDaysRow[0]?.count ?? 0);

  return {
    pomodoroCount,
    totalMinutes,
    activeDays,
    avgPomodorosPerDay: activeDays > 0 ? Math.round((pomodoroCount / activeDays) * 10) / 10 : 0,
    avgMinutesPerDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
  };
};

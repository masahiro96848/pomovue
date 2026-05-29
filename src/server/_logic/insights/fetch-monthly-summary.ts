import type { PrismaClient } from "@/generated/prisma/client";

export type MonthlySummary = {
  /** "YYYY-MM" 形式 */
  month: string;
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPerDay: number;
};

type RawRow = {
  month: string;
  pomodoro_count: bigint;
  total_minutes: bigint;
  active_days: bigint;
};

/**
 * 直近 N ヶ月の月別サマリーを取得する（JST 基準、新しい順）。
 *
 * DATE_TRUNC('month', ...) で月単位にグループ化し、completed フィルタは
 * COUNT(*) FILTER (WHERE completed) で 1 クエリ内で完結。
 */
export const fetchMonthlySummary = async (
  prisma: PrismaClient,
  userId: string,
  fromMonthUTC: Date,
  limit: number,
): Promise<MonthlySummary[]> => {
  const rows = await prisma.$queryRaw<RawRow[]>`
    SELECT
      TO_CHAR(DATE_TRUNC('month', "started_at" AT TIME ZONE 'Asia/Tokyo'), 'YYYY-MM') AS month,
      COUNT(*) FILTER (WHERE "completed" = true)::bigint AS pomodoro_count,
      SUM("duration_minutes")::bigint AS total_minutes,
      COUNT(DISTINCT DATE("started_at" AT TIME ZONE 'Asia/Tokyo'))::bigint AS active_days
    FROM "time_entries"
    WHERE "user_id" = ${userId}::uuid
      AND "session_type"::text = 'pomodoro'
      AND "started_at" >= ${fromMonthUTC}
    GROUP BY month
    ORDER BY month DESC
    LIMIT ${limit}
  `;

  return rows.map((row) => {
    const pomodoroCount = Number(row.pomodoro_count);
    const activeDays = Number(row.active_days);
    return {
      month: row.month,
      pomodoroCount,
      totalMinutes: Number(row.total_minutes),
      activeDays,
      avgPerDay: activeDays > 0 ? Math.round((pomodoroCount / activeDays) * 10) / 10 : 0,
    };
  });
};

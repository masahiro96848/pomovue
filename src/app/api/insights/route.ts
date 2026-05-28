import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";
import { calculateStreaks } from "@shared/lib/streak";

const MONTHLY_SUMMARY_LIMIT = 6;

/** 月初 (JST 0:00) を UTC Date として返す */
const getMonthStartUTC = (year: number, monthZeroBased: number): Date => {
  // JST 0:00 = UTC 15:00 (前日)
  return new Date(Date.UTC(year, monthZeroBased, 1, -9, 0, 0, 0));
};

export async function GET() {
  try {
    const { user } = await requireAuth();

    const todayJST = getTodayJST();
    const todayStr = toDateStringJST(todayJST);
    const thisMonday = getMondayJST(todayJST);
    const nextMonday = new Date(thisMonday);
    nextMonday.setUTCDate(nextMonday.getUTCDate() + 7);

    const monthStartStr = todayStr.slice(0, 7) + "-01"; // "YYYY-MM-01"
    const monthStartUTC = getMonthStartUTC(
      Number(monthStartStr.slice(0, 4)),
      Number(monthStartStr.slice(5, 7)) - 1,
    );

    // 月別サマリーは 直近 6 ヶ月分なので 6 ヶ月前の月初から
    const monthlyFromUTC = (() => {
      const d = new Date(monthStartUTC);
      d.setUTCMonth(d.getUTCMonth() - (MONTHLY_SUMMARY_LIMIT - 1));
      return d;
    })();

    const [
      completedAgg,
      dayCountsRaw,
      thisWeekCompletedCount,
      thisWeekTotalsAgg,
      thisWeekActiveDaysRaw,
      thisMonthCompletedCount,
      monthlyRaw,
    ] = await Promise.all([
      // 1) 完了サマリー (totalPomodoros, totalMinutes)
      prisma.timeEntry.aggregate({
        where: { userId: user.id, sessionType: "pomodoro", completed: true },
        _count: { _all: true },
        _sum: { durationMinutes: true },
      }),
      // 2) 完了ポモの日別カウント (JST) — activeDays / bestDay / streak 共用
      prisma.$queryRaw<{ day: string; count: bigint }[]>`
        SELECT
          TO_CHAR(DATE("started_at" AT TIME ZONE 'Asia/Tokyo'), 'YYYY-MM-DD') AS day,
          COUNT(*)::bigint AS count
        FROM "time_entries"
        WHERE "user_id" = ${user.id}::uuid
          AND "session_type"::text = 'pomodoro'
          AND "completed" = true
        GROUP BY day
      `,
      // 3) 今週の完了ポモ数
      prisma.timeEntry.count({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          startedAt: { gte: thisMonday, lt: nextMonday },
        },
      }),
      // 4) 今週の作業時間 (完了 + 中断)
      prisma.timeEntry.aggregate({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          startedAt: { gte: thisMonday, lt: nextMonday },
        },
        _sum: { durationMinutes: true },
      }),
      // 5) 今週の活動日数 (完了 + 中断 distinct DATE)
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(DISTINCT DATE("started_at" AT TIME ZONE 'Asia/Tokyo'))::bigint AS count
        FROM "time_entries"
        WHERE "user_id" = ${user.id}::uuid
          AND "session_type"::text = 'pomodoro'
          AND "started_at" >= ${thisMonday}
          AND "started_at" < ${nextMonday}
      `,
      // 6) 今月の完了ポモ数
      prisma.timeEntry.count({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          startedAt: { gte: monthStartUTC },
        },
      }),
      // 7) 月別サマリー (完了 count + 全 sum + 活動日数) を直近 6 ヶ月分
      prisma.$queryRaw<
        {
          month: string;
          pomodoro_count: bigint;
          total_minutes: bigint;
          active_days: bigint;
        }[]
      >`
        SELECT
          TO_CHAR(DATE_TRUNC('month', "started_at" AT TIME ZONE 'Asia/Tokyo'), 'YYYY-MM') AS month,
          COUNT(*) FILTER (WHERE "completed" = true)::bigint AS pomodoro_count,
          SUM("duration_minutes")::bigint AS total_minutes,
          COUNT(DISTINCT DATE("started_at" AT TIME ZONE 'Asia/Tokyo'))::bigint AS active_days
        FROM "time_entries"
        WHERE "user_id" = ${user.id}::uuid
          AND "session_type"::text = 'pomodoro'
          AND "started_at" >= ${monthlyFromUTC}
        GROUP BY month
        ORDER BY month DESC
        LIMIT ${MONTHLY_SUMMARY_LIMIT}
      `,
    ]);

    const totalPomodoros = completedAgg._count._all;
    const totalMinutes = completedAgg._sum.durationMinutes ?? 0;

    // 日別カウントから派生する値
    const dayCountEntries = dayCountsRaw.map((r) => ({ day: r.day, count: Number(r.count) }));
    const activeDays = dayCountEntries.length;
    const avgPerDay = activeDays > 0 ? Math.round((totalPomodoros / activeDays) * 10) / 10 : 0;

    let bestDay: { date: string; count: number } | null = null;
    for (const entry of dayCountEntries) {
      if (!bestDay || entry.count > bestDay.count) {
        bestDay = { date: entry.day, count: entry.count };
      }
    }

    const { currentStreak, longestStreak } = calculateStreaks(
      dayCountEntries.map((e) => e.day),
      todayStr,
    );

    const thisWeek = thisWeekCompletedCount;
    const thisWeekMinutes = thisWeekTotalsAgg._sum.durationMinutes ?? 0;
    const thisWeekActiveDays = Number(thisWeekActiveDaysRaw[0]?.count ?? 0);
    const thisMonth = thisMonthCompletedCount;

    const monthlySummary = monthlyRaw.map((row) => {
      const pomoCount = Number(row.pomodoro_count);
      const days = Number(row.active_days);
      return {
        month: row.month,
        pomodoroCount: pomoCount,
        totalMinutes: Number(row.total_minutes),
        activeDays: days,
        avgPerDay: days > 0 ? Math.round((pomoCount / days) * 10) / 10 : 0,
      };
    });

    return successResponse({
      totalPomodoros,
      totalMinutes,
      currentStreak,
      longestStreak,
      thisWeek,
      thisWeekMinutes,
      thisWeekActiveDays,
      thisMonth,
      bestDay,
      avgPerDay,
      monthlySummary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

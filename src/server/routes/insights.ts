import { Hono } from "hono";

import { addDaysUTC, getMondayJST, getTodayJST, toDateStringJST } from "@shared/lib/date";
import { calculateStreaks } from "@shared/lib/streak";

import {
  computeBestDay,
  fetchActiveDays,
  fetchDailyPomodoroStats,
  fetchMonthlySummary,
  fetchThisMonthCount,
  fetchThisWeekStats,
  fetchWeeklyGoal,
  fetchWeeklyProgress,
} from "../_logic/insights";

import type { AppEnv } from "../types";

const MONTHLY_SUMMARY_LIMIT = 6;
// 現在のストリーク判定に十分な遡及窓（日数）。これより前の活動日は読み込まない。
const STREAK_LOOKBACK_DAYS = 365;

/** JST 月初を UTC Date で返す（JST 00:00 = UTC 前日 15:00 = UTC オフセット -9 時間） */
const getJSTMonthStartAsUTC = (year: number, monthZeroBased: number): Date =>
  new Date(Date.UTC(year, monthZeroBased, 1, -9, 0, 0, 0));

const app = new Hono<AppEnv>();

// GET /api/insights — 全期間・今週・今月・月別の集計とストリーク・ベストデイをまとめて返す。
app.get("/", async (c) => {
  const db = c.get("db");
  const userId = c.get("userId");

  const todayJST = getTodayJST();
  const todayStr = toDateStringJST(todayJST);
  const thisMonday = getMondayJST(todayJST);
  const nextMonday = addDaysUTC(thisMonday, 7);

  const year = Number(todayStr.slice(0, 4));
  const month = Number(todayStr.slice(5, 7)) - 1;
  const monthStartUTC = getJSTMonthStartAsUTC(year, month);
  const monthlyFromUTC = new Date(monthStartUTC);
  monthlyFromUTC.setUTCMonth(monthlyFromUTC.getUTCMonth() - (MONTHLY_SUMMARY_LIMIT - 1));

  const [dailyStats, thisWeek, thisMonth, monthlySummary] = await Promise.all([
    fetchDailyPomodoroStats(db, userId),
    fetchThisWeekStats(db, userId, thisMonday, nextMonday),
    fetchThisMonthCount(db, userId, monthStartUTC),
    fetchMonthlySummary(db, userId, monthlyFromUTC, MONTHLY_SUMMARY_LIMIT),
  ]);

  const { days: dayCounts, totalPomodoros, totalMinutes } = dailyStats;
  const activeDays = dayCounts.length;
  const avgPerDay = activeDays > 0 ? Math.round((totalPomodoros / activeDays) * 10) / 10 : 0;
  const bestDay = computeBestDay(dayCounts);
  const { currentStreak, longestStreak } = calculateStreaks(
    dayCounts.map((d) => d.day),
    todayStr,
  );

  return c.json({
    data: {
      totalPomodoros,
      totalMinutes,
      currentStreak,
      longestStreak,
      thisWeek: thisWeek.completedCount,
      thisWeekMinutes: thisWeek.totalMinutes,
      thisWeekActiveDays: thisWeek.activeDays,
      thisMonth,
      bestDay,
      avgPerDay,
      monthlySummary,
    },
  });
});

// GET /api/insights/streak — 今週の週間進捗と現在のストリーク（軽量版）。
app.get("/streak", async (c) => {
  const db = c.get("db");
  const userId = c.get("userId");

  const todayJST = getTodayJST();
  const todayStr = toDateStringJST(todayJST);
  const weekStart = getMondayJST(todayJST);
  const weekEnd = addDaysUTC(weekStart, 7);
  // 直近 STREAK_LOOKBACK_DAYS 日（今日を含む）に限定して活動日を読む。
  const streakFrom = addDaysUTC(todayJST, -(STREAK_LOOKBACK_DAYS - 1));

  const [activeDays, weeklyProgress] = await Promise.all([
    fetchActiveDays(db, userId, streakFrom),
    fetchWeeklyProgress(db, userId, weekStart, weekEnd),
  ]);

  const { currentStreak } = calculateStreaks(activeDays, todayStr);

  return c.json({ data: { currentStreak, weeklyProgress } });
});

// GET /api/insights/weekly-goal — Today 週間目標バナー用（週間目標 + 今週の完了数 + ゴール別内訳）。
app.get("/weekly-goal", async (c) => {
  const db = c.get("db");
  const userId = c.get("userId");

  const todayJST = getTodayJST();
  const weekStart = getMondayJST(todayJST);
  const weekEnd = addDaysUTC(weekStart, 7);

  const weeklyGoal = await fetchWeeklyGoal(db, userId, weekStart, weekEnd);

  return c.json({ data: weeklyGoal });
});

export default app;

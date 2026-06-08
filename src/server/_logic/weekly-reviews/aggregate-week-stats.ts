import { and, eq, gte, lte } from "drizzle-orm";

import { goals, tasks, timeEntries } from "@external/db/drizzle";

import { DAY_LABELS_JA } from "@shared/lib/date";

import { computeWeekSummary, type WeekSummary } from "./aggregate-week-summary";

import type { Db } from "@server/types";
import type { FocusLevel, InterruptionReason } from "../time-entries/types";

export type TimeOfDaySlot = "morning" | "afternoon" | "evening" | "night";

export type WeekStats = {
  summary: WeekSummary;
  byDayOfWeek: { day: string; count: number }[];
  byGoal: {
    goalName: string;
    goalColor: string | null;
    pomodoroCount: number;
    totalMinutes: number;
  }[];
  byFocusLevel: { level: FocusLevel; count: number; percentage: number }[];
  interruptionStats: {
    completedCount: number;
    interruptedCount: number;
    interruptionRate: number;
    byReason: { reason: string; count: number }[];
  };
  byTimeOfDay: { slot: TimeOfDaySlot; count: number; percentage: number }[];
  maxStreak: number;
};

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// JST 換算の時刻帯（6-11 morning / 12-17 afternoon / 18-23 evening / それ以外 night）を返す。
const toTimeOfDaySlot = (startedAt: Date): TimeOfDaySlot => {
  const hour = new Date(startedAt.getTime() + JST_OFFSET_MS).getUTCHours();
  if (hour >= 6 && hour <= 11) return "morning";
  if (hour >= 12 && hour <= 17) return "afternoon";
  if (hour >= 18 && hour <= 23) return "evening";
  return "night";
};

// 曜日カウント配列（日〜土の固定順）から最長連続稼働日数を計算する。
const computeMaxStreak = (byDayOfWeek: { count: number }[]): number => {
  let max = 0;
  let cur = 0;
  for (const d of byDayOfWeek) {
    if (d.count > 0) {
      cur += 1;
      if (cur > max) max = cur;
    } else {
      cur = 0;
    }
  }
  return max;
};

const percentage = (count: number, total: number): number =>
  total > 0 ? Math.round((count / total) * 100) : 0;

// 週次詳細統計を集計する（曜日別 / ゴール別 / 集中度 / 中断統計 / 時間帯別 / 最長連続日数）。
// 完了ポモドーロ（ゴール join 付き）と中断ポモドーロを 2 クエリで取得し、整形は JS 側で実施する。
export const aggregateWeekStats = async (
  db: Db,
  userId: string,
  weekStart: Date,
  weekEnd: Date,
): Promise<WeekStats> => {
  const [completed, interrupted] = await Promise.all([
    db
      .select({
        startedAt: timeEntries.startedAt,
        durationMinutes: timeEntries.durationMinutes,
        focusLevel: timeEntries.focusLevel,
        goalName: goals.name,
        goalColor: goals.color,
      })
      .from(timeEntries)
      .innerJoin(tasks, eq(tasks.id, timeEntries.taskId))
      .leftJoin(goals, eq(goals.id, tasks.goalId))
      .where(
        and(
          eq(timeEntries.userId, userId),
          eq(timeEntries.sessionType, "pomodoro"),
          eq(timeEntries.completed, true),
          gte(timeEntries.startedAt, weekStart),
          lte(timeEntries.startedAt, weekEnd),
        ),
      ),
    db
      .select({ interruptionReason: timeEntries.interruptionReason })
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.userId, userId),
          eq(timeEntries.sessionType, "pomodoro"),
          eq(timeEntries.completed, false),
          gte(timeEntries.startedAt, weekStart),
          lte(timeEntries.startedAt, weekEnd),
        ),
      ),
  ]);

  const summary = computeWeekSummary(completed);

  // 曜日別（日〜土の順に 0 埋め）
  const dayCountMap = new Map<number, number>();
  for (const row of completed) {
    const dow = row.startedAt.getUTCDay();
    dayCountMap.set(dow, (dayCountMap.get(dow) ?? 0) + 1);
  }
  const byDayOfWeek = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    day: DAY_LABELS_JA[d] ?? "",
    count: dayCountMap.get(d) ?? 0,
  }));

  // ゴール別（goalName + goalColor で集計、件数降順）
  const goalMap = new Map<
    string,
    { goalName: string; goalColor: string | null; pomodoroCount: number; totalMinutes: number }
  >();
  for (const row of completed) {
    const goalName = row.goalName ?? "未分類";
    const goalColor = row.goalColor ?? null;
    const key = `${goalName}\u0000${goalColor ?? ""}`;
    const cur = goalMap.get(key) ?? { goalName, goalColor, pomodoroCount: 0, totalMinutes: 0 };
    cur.pomodoroCount += 1;
    cur.totalMinutes += row.durationMinutes;
    goalMap.set(key, cur);
  }
  const byGoal = Array.from(goalMap.values()).sort((a, b) => b.pomodoroCount - a.pomodoroCount);

  // 集中度（high/medium/low の固定順 + パーセンテージ）
  const focusCountMap = new Map<FocusLevel, number>();
  for (const row of completed) {
    if (row.focusLevel)
      focusCountMap.set(row.focusLevel, (focusCountMap.get(row.focusLevel) ?? 0) + 1);
  }
  const focusTotal = Array.from(focusCountMap.values()).reduce((s, c) => s + c, 0);
  const byFocusLevel = (["high", "medium", "low"] as const).map((level) => {
    const count = focusCountMap.get(level) ?? 0;
    return { level, count, percentage: percentage(count, focusTotal) };
  });

  // 中断統計
  const completedCount = summary.pomodoroCount;
  const interruptedCount = interrupted.length;
  const totalSessions = completedCount + interruptedCount;
  const interruptionRate = percentage(interruptedCount, totalSessions);
  const reasonCountMap = new Map<InterruptionReason, number>();
  for (const row of interrupted) {
    const reason = row.interruptionReason ?? "other";
    reasonCountMap.set(reason, (reasonCountMap.get(reason) ?? 0) + 1);
  }
  const byReason = Array.from(reasonCountMap.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  // 時間帯別（4 スロット固定順 + パーセント）
  const slotCountMap = new Map<TimeOfDaySlot, number>();
  for (const row of completed) {
    const slot = toTimeOfDaySlot(row.startedAt);
    slotCountMap.set(slot, (slotCountMap.get(slot) ?? 0) + 1);
  }
  const timeOfDayTotal = Array.from(slotCountMap.values()).reduce((s, c) => s + c, 0);
  const byTimeOfDay = (["morning", "afternoon", "evening", "night"] as const).map((slot) => {
    const count = slotCountMap.get(slot) ?? 0;
    return { slot, count, percentage: percentage(count, timeOfDayTotal) };
  });

  const maxStreak = computeMaxStreak(byDayOfWeek);

  return {
    summary,
    byDayOfWeek,
    byGoal,
    byFocusLevel,
    interruptionStats: { completedCount, interruptedCount, interruptionRate, byReason },
    byTimeOfDay,
    maxStreak,
  };
};

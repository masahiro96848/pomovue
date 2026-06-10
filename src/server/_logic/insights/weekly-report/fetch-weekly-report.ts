import { and, eq, gte, lte } from "drizzle-orm";

import { goals, tasks, timeEntries } from "@external/db/drizzle";

import { addDaysUTC, getSundayUTC, getWeekEndUTC, toDateStringUTC } from "@shared/lib/date";

import { aggregateWeekStats } from "../../weekly-reviews/aggregate-week-stats";

import type { Db } from "@server/types";
import type { WeekStats } from "../../weekly-reviews/aggregate-week-stats";

// 達成予測のペース算出窓（直近 4 週 = 今日を含む 28 日間）
const RECENT_PACE_DAYS = 28;
const RECENT_PACE_WEEKS = 4;

export type WeeklyReportWeek = {
  weekStartDate: string;
  weekEndDate: string;
  summary: WeekStats["summary"];
  stats: Omit<WeekStats, "summary">;
  plannedPomodoros: number;
  plannedDonePomodoros: number;
};

export type GoalInvestment = {
  goalId: string;
  goalName: string;
  goalColor: string | null;
  estimatedTotalPomodoros: number;
  donePomodoros: number;
  recentWeeklyPace: number;
};

export type WeeklyReport = {
  weeks: WeeklyReportWeek[];
  goals: GoalInvestment[];
};

/** from..to を覆う週開始日（日曜・UTC）を古い順に列挙する */
const enumerateWeekStarts = (from: Date, to: Date): Date[] => {
  const lastWeekStart = getSundayUTC(to);
  const starts: Date[] = [];
  for (let weekStart = getSundayUTC(from); weekStart <= lastWeekStart; ) {
    starts.push(weekStart);
    weekStart = addDaysUTC(weekStart, 7);
  }
  return starts;
};

const toWeekKey = (dateStr: string): string =>
  toDateStringUTC(getSundayUTC(new Date(`${dateStr}T00:00:00.000Z`)));

type PlannedByWeek = {
  // 週開始日キー → その週に scheduledDate を持つタスクの見積ポモ合計（見積なしは対象外）
  planned: Map<string, number>;
  // 週開始日キー → 上記タスクをその週内に実行した完了ポモ数（予定消化率の分子）
  plannedDone: Map<string, number>;
};

/** 予定消化率の素材（週ごとの見積合計 + 計画タスクの週内消化数）を集計する */
const fetchPlannedByWeek = async (
  db: Db,
  userId: string,
  firstWeekStart: Date,
  lastWeekEnd: Date,
): Promise<PlannedByWeek> => {
  const fromStr = toDateStringUTC(firstWeekStart);
  const toStr = toDateStringUTC(lastWeekEnd);

  const [taskRows, doneRows] = await Promise.all([
    db
      .select({ scheduledDate: tasks.scheduledDate, estimatedPomodoros: tasks.estimatedPomodoros })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, userId),
          gte(tasks.scheduledDate, fromStr),
          lte(tasks.scheduledDate, toStr),
        ),
      ),
    db
      .select({
        scheduledDate: tasks.scheduledDate,
        estimatedPomodoros: tasks.estimatedPomodoros,
        startedAt: timeEntries.startedAt,
      })
      .from(timeEntries)
      .innerJoin(tasks, eq(tasks.id, timeEntries.taskId))
      .where(
        and(
          eq(timeEntries.userId, userId),
          eq(timeEntries.sessionType, "pomodoro"),
          eq(timeEntries.completed, true),
          gte(tasks.scheduledDate, fromStr),
          lte(tasks.scheduledDate, toStr),
        ),
      ),
  ]);

  const planned = new Map<string, number>();
  for (const row of taskRows) {
    if (!row.scheduledDate || row.estimatedPomodoros == null) continue;
    const weekKey = toWeekKey(row.scheduledDate);
    planned.set(weekKey, (planned.get(weekKey) ?? 0) + row.estimatedPomodoros);
  }

  const plannedDone = new Map<string, number>();
  for (const row of doneRows) {
    if (!row.scheduledDate || row.estimatedPomodoros == null) continue;
    // 「定めた週に実行した分」のみ消化に数える（計画週と実行週が一致するエントリ）
    const plannedWeekKey = toWeekKey(row.scheduledDate);
    const executedWeekKey = toDateStringUTC(getSundayUTC(row.startedAt));
    if (plannedWeekKey !== executedWeekKey) continue;
    plannedDone.set(plannedWeekKey, (plannedDone.get(plannedWeekKey) ?? 0) + 1);
  }

  return { planned, plannedDone };
};

/** アクティブゴールごとの累積投資（見積合計・累積完了ポモ・直近 4 週ペース）を返す */
const fetchGoalInvestments = async (
  db: Db,
  userId: string,
  now: Date,
): Promise<GoalInvestment[]> => {
  const paceFrom = addDaysUTC(now, -RECENT_PACE_DAYS);

  const [goalRows, estimateRows, doneRows] = await Promise.all([
    db
      .select({ id: goals.id, name: goals.name, color: goals.color })
      .from(goals)
      .where(and(eq(goals.userId, userId), eq(goals.status, "active"))),
    db
      .select({ goalId: tasks.goalId, estimatedPomodoros: tasks.estimatedPomodoros })
      .from(tasks)
      .where(eq(tasks.userId, userId)),
    db
      .select({ goalId: tasks.goalId, startedAt: timeEntries.startedAt })
      .from(timeEntries)
      .innerJoin(tasks, eq(tasks.id, timeEntries.taskId))
      .where(
        and(
          eq(timeEntries.userId, userId),
          eq(timeEntries.sessionType, "pomodoro"),
          eq(timeEntries.completed, true),
        ),
      ),
  ]);

  const estimateByGoal = new Map<string, number>();
  for (const row of estimateRows) {
    if (!row.goalId || row.estimatedPomodoros == null) continue;
    estimateByGoal.set(row.goalId, (estimateByGoal.get(row.goalId) ?? 0) + row.estimatedPomodoros);
  }

  const doneByGoal = new Map<string, number>();
  const recentDoneByGoal = new Map<string, number>();
  for (const row of doneRows) {
    if (!row.goalId) continue;
    doneByGoal.set(row.goalId, (doneByGoal.get(row.goalId) ?? 0) + 1);
    if (row.startedAt >= paceFrom) {
      recentDoneByGoal.set(row.goalId, (recentDoneByGoal.get(row.goalId) ?? 0) + 1);
    }
  }

  return goalRows.map((goal) => ({
    goalId: goal.id,
    goalName: goal.name,
    goalColor: goal.color ?? null,
    estimatedTotalPomodoros: estimateByGoal.get(goal.id) ?? 0,
    donePomodoros: doneByGoal.get(goal.id) ?? 0,
    recentWeeklyPace:
      Math.round(((recentDoneByGoal.get(goal.id) ?? 0) / RECENT_PACE_WEEKS) * 10) / 10,
  }));
};

/**
 * 週次推移レポート（#554）。from..to を週バケット（日曜始まり・weekly-reviews と同一規則）に
 * 分割し、各週の summary / stats / 予定ポモ合計と、ゴール別の累積投資を返す。
 */
export const fetchWeeklyReport = async (
  db: Db,
  userId: string,
  range: { from: Date; to: Date },
  now: Date,
): Promise<WeeklyReport> => {
  const weekStarts = enumerateWeekStarts(range.from, range.to);
  const firstWeekStart = weekStarts[0];
  const lastWeekStart = weekStarts[weekStarts.length - 1];
  if (!firstWeekStart || !lastWeekStart) return { weeks: [], goals: [] };

  const [weekStatsList, plannedByWeek, goalInvestments] = await Promise.all([
    Promise.all(
      weekStarts.map((weekStart) =>
        aggregateWeekStats(db, userId, weekStart, getWeekEndUTC(weekStart)),
      ),
    ),
    fetchPlannedByWeek(db, userId, firstWeekStart, getWeekEndUTC(lastWeekStart)),
    fetchGoalInvestments(db, userId, now),
  ]);

  const weeks: WeeklyReportWeek[] = [];
  weekStarts.forEach((weekStart, index) => {
    const weekStats = weekStatsList[index];
    if (!weekStats) return;
    const weekStartDate = toDateStringUTC(weekStart);
    const { summary, ...stats } = weekStats;
    weeks.push({
      weekStartDate,
      weekEndDate: toDateStringUTC(addDaysUTC(weekStart, 6)),
      summary,
      stats,
      plannedPomodoros: plannedByWeek.planned.get(weekStartDate) ?? 0,
      plannedDonePomodoros: plannedByWeek.plannedDone.get(weekStartDate) ?? 0,
    });
  });

  return { weeks, goals: goalInvestments };
};

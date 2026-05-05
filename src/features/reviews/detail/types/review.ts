export type WeeklyReview = {
  id: string;
  weekStartDate: string;
  weekEndDate: string;
  pomodoroCount: number;
  totalMinutes: number;
  prevPomodoroCount: number;
  prevTotalMinutes: number;
  createdAt: string;
  updatedAt: string;
};

export type WeeklySummary = {
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPomodorosPerDay: number;
  avgMinutesPerDay: number;
};

export type TaskPomodoroRanking = {
  taskId: string;
  taskTitle: string;
  goalName: string | null;
  pomodoroCount: number;
  totalMinutes: number;
  estimatedPomodoros: number | null;
};

import type { FocusLevel } from "@external/dto/time-entry/time-entry.dto";

export type FocusLevelStat = {
  level: FocusLevel;
  count: number;
  percentage: number;
};

export type WeeklyReviewDetail = WeeklyReview & {
  summary: WeeklySummary;
  taskRanking: TaskPomodoroRanking[];
};

export type DayOfWeekStat = {
  day: string;
  count: number;
};

export type GoalStat = {
  goalName: string;
  goalColor: string | null;
  pomodoroCount: number;
  totalMinutes: number;
};

export type InterruptionStats = {
  completedCount: number;
  interruptedCount: number;
  interruptionRate: number;
  byReason: { reason: string; count: number }[];
};

export type WeeklyReviewStats = {
  byDayOfWeek: DayOfWeekStat[];
  byGoal: GoalStat[];
  byFocusLevel: FocusLevelStat[];
  interruptionStats: InterruptionStats;
};

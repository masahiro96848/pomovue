import type { FocusLevel } from "@external/dto/time-entry/time-entry.dto";

export type WeeklySummary = {
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPomodorosPerDay: number;
  avgMinutesPerDay: number;
};

export type ReflectionNote = {
  nextAction: string | null;
  memo: string | null;
};

export type WeeklyReview = {
  weekStartDate: string;
  weekEndDate: string;
  pomodoroCount: number;
  totalMinutes: number;
  summary: WeeklySummary;
  reflectionNote: ReflectionNote | null;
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

export type FocusLevelStat = {
  level: FocusLevel;
  count: number;
  percentage: number;
};

export type InterruptionStats = {
  completedCount: number;
  interruptedCount: number;
  interruptionRate: number;
  byReason: { reason: string; count: number }[];
};

export type TimeOfDaySlot = "morning" | "afternoon" | "evening" | "night";

export type TimeOfDayStat = {
  slot: TimeOfDaySlot;
  count: number;
  percentage: number;
};

export type WeeklyReviewStats = {
  byDayOfWeek: DayOfWeekStat[];
  byGoal: GoalStat[];
  byFocusLevel: FocusLevelStat[];
  interruptionStats: InterruptionStats;
  byTimeOfDay: TimeOfDayStat[];
  /** その週の最長連続稼働日数 */
  maxStreak: number;
};

export type WeeklyReviewNavigation = {
  prevWeekStart: string | null;
  nextWeekStart: string | null;
};

export type WeeklyReviewPageData = {
  review: WeeklyReview | null;
  prevWeekSummary: WeeklySummary | null;
  stats: WeeklyReviewStats | null;
  navigation: WeeklyReviewNavigation;
};

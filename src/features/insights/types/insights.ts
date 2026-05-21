export type MonthlySummary = {
  month: string; // "2026-05"
  pomodoroCount: number;
  totalMinutes: number;
  activeDays: number;
  avgPerDay: number;
};

export type InsightsData = {
  totalPomodoros: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
  thisWeek: number;
  thisWeekMinutes: number;
  thisWeekActiveDays: number;
  thisMonth: number;
  bestDay: { date: string; count: number } | null;
  avgPerDay: number;
  monthlySummary: MonthlySummary[];
};

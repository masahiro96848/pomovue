export type CalendarDay = {
  date: string; // "2026-04-25"
  count: number;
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
  calendar: CalendarDay[];
};

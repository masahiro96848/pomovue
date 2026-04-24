export type InsightPeriod = "1m" | "3m" | "all";

export type WeekTrend = {
  weekLabel: string;
  pomodoroCount: number;
  totalMinutes: number;
  highFocusRate: number;
};

export type GoalDistribution = {
  goalName: string;
  goalColor: string | null;
  pomodoroCount: number;
  totalMinutes: number;
  percentage: number;
};

export type EnergyMapCell = {
  day: number;
  hour: number;
  count: number;
};

export type HourFocus = {
  hour: number;
  highRate: number;
  count: number;
};

export type DayFocus = {
  day: string;
  highRate: number;
  count: number;
};

export type InsightCard = {
  type: "golden_time" | "growth" | "goal_shift" | "focus_pattern" | "weak_day";
  message: string;
  detail: string | null;
};

export type InsightsData = {
  trends: WeekTrend[];
  goalDistribution: GoalDistribution[];
  energyMap: EnergyMapCell[];
  focusAnalysis: {
    byHour: HourFocus[];
    byDayOfWeek: DayFocus[];
  };
  cards: InsightCard[];
  totalPomodoros: number;
  totalMinutes: number;
};

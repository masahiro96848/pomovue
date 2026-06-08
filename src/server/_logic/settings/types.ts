export type SettingsProfile = {
  id: string;
  email: string;
  name: string;
  timezone: string;
  weeklyPomodoroGoal: number | null;
  createdAt: string;
};

export type UpdateProfileInput = {
  name: string;
};

export type WeeklyGoalApplyFrom = "this_week" | "next_week";

export type UpdateWeeklyGoalInput = {
  weeklyPomodoroGoal: number;
  applyFrom: WeeklyGoalApplyFrom;
};

export type WeeklyGoalResult = {
  weeklyPomodoroGoal: number;
  applyFrom: WeeklyGoalApplyFrom;
};

export type AccountDeletion = {
  deletedAt: string;
};

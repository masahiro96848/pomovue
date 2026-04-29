export type FeatureKey = "goals" | "reviews" | "insights";

export type UnlockCondition = {
  label: string;
  minPomodoros: number;
  minCompletedTasks: number;
};

export const UNLOCK_CONDITIONS: Record<FeatureKey, UnlockCondition> = {
  goals: {
    label: "ゴール",
    minPomodoros: 3,
    minCompletedTasks: 2,
  },
  reviews: {
    label: "振り返り",
    minPomodoros: 10,
    minCompletedTasks: 0,
  },
  insights: {
    label: "インサイト",
    minPomodoros: 10,
    minCompletedTasks: 0,
  },
};

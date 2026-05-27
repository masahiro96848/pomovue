export type WeeklyGoalPreset = {
  value: number;
  label: string;
  description: string;
  emoji: string;
  isRecommended: boolean;
};

/**
 * オンボーディング Step 4 の週間ポモドーロ目標プリセット。
 * 1 ポモドーロ = 25 分換算で「約 N 時間 / 週」を表示する。
 */
export const WEEKLY_GOAL_PRESETS: readonly WeeklyGoalPreset[] = [
  {
    value: 5,
    label: "5 ポモドーロ",
    description: "約 2 時間 / 週",
    emoji: "🌱",
    isRecommended: false,
  },
  {
    value: 10,
    label: "10 ポモドーロ",
    description: "約 4 時間 / 週",
    emoji: "🌿",
    isRecommended: true,
  },
  {
    value: 15,
    label: "15 ポモドーロ",
    description: "約 6 時間 / 週",
    emoji: "🌳",
    isRecommended: false,
  },
  {
    value: 25,
    label: "25 ポモドーロ",
    description: "約 10 時間 / 週",
    emoji: "🔥",
    isRecommended: false,
  },
] as const;

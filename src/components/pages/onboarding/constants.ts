import type { components } from "@external/api-client/generated/types";

type OnboardingComplete = components["schemas"]["OnboardingComplete"];

export type LearningTimeKey = NonNullable<OnboardingComplete["usagePurpose"]>;

export type OnboardingStep = 1 | 2 | 3;

// Step 切替アニメーションの方向（タップで進む = forward / 戻る = backward）。
export type StepDirection = "forward" | "backward";

// Step 1: 学習時間バケット → Step 2 で推奨表示するポモドーロ数。
// recommended は WEEKLY_GOAL_PRESETS の value と一致させる。
export const LEARNING_TIME_OPTIONS: {
  key: LearningTimeKey;
  label: string;
  sub: string;
  emoji: string;
  recommended: number;
}[] = [
  {
    key: "under5",
    label: "週 5 時間未満",
    sub: "まずは少しずつ始めたい",
    emoji: "🌱",
    recommended: 5,
  },
  {
    key: "5-10",
    label: "週 5 - 10 時間",
    sub: "平日に毎日 1 - 2 時間ほど",
    emoji: "🌿",
    recommended: 10,
  },
  {
    key: "10-20",
    label: "週 10 - 20 時間",
    sub: "しっかり時間を確保している",
    emoji: "🌳",
    recommended: 15,
  },
  {
    key: "over20",
    label: "週 20 時間以上",
    sub: "がっつり取り組んでいる",
    emoji: "🔥",
    recommended: 25,
  },
];

// Step 2: 週間ポモドーロ目標プリセット（タップで即選択 → 次へ）。
export const WEEKLY_GOAL_PRESETS: {
  value: number;
  label: string;
  description: string;
  emoji: string;
}[] = [
  { value: 5, label: "5 ポモドーロ", description: "約 2 時間 / 週", emoji: "🌱" },
  { value: 10, label: "10 ポモドーロ", description: "約 4 時間 / 週", emoji: "🌿" },
  { value: 15, label: "15 ポモドーロ", description: "約 6 時間 / 週", emoji: "🌳" },
  { value: 25, label: "25 ポモドーロ", description: "約 10 時間 / 週", emoji: "🔥" },
];

export const POMODORO_MINUTES = 25;
export const TOTAL_STEPS = 3;

export const DEFAULT_GOAL_COLOR = "#f97316";

export const GOAL_COLORS: { value: string; label: string }[] = [
  { value: "#f97316", label: "Orange" },
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Green" },
  { value: "#f59e0b", label: "Yellow" },
  { value: "#8b5cf6", label: "Purple" },
  { value: "#ef4444", label: "Red" },
  { value: "#ec4899", label: "Pink" },
  { value: "#6b7280", label: "Gray" },
];

export const GOAL_SUGGESTIONS = [
  "英語学習",
  "プログラミング",
  "読書",
  "資格勉強",
  "デザイン",
  "ライティング",
];

// 週間ポモドーロ数 → 集中時間（時間）。1 ポモドーロ = 25 分。
export const pomodorosToHours = (pomodoros: number): number =>
  Math.round((pomodoros * POMODORO_MINUTES) / 60);

// 学習時間バケット → Step 2 で推奨マークを付けるポモドーロ数。
export const recommendedWeeklyGoalFor = (key: LearningTimeKey): number =>
  LEARNING_TIME_OPTIONS.find((option) => option.key === key)?.recommended ?? 10;

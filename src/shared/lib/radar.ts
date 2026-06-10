import type { components } from "@external/api-client/generated/types";

type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];

// 週間目標（weeklyPomodoroGoal）未設定時に集中量軸の分母に使う値（設定可能範囲 1..50 の中庸）
export const FALLBACK_WEEKLY_GOAL = 25;

// byFocusLevel の加重スコア（high=100 / medium=60 / low=30）
const FOCUS_LEVEL_WEIGHTS: Record<string, number> = { high: 100, medium: 60, low: 30 };

// サーバはゴール未紐付けを goalName="未分類"（goalColor=null）で返す（aggregate-week-stats.ts）
const isUngroupedGoal = (entry: WeekStats["byGoal"][number]): boolean =>
  entry.goalName === "未分類" && entry.goalColor === null;

export type GrowthRadarAxisKey =
  | "focusVolume"
  | "consistency"
  | "focusQuality"
  | "stability"
  | "goalAlignment";

export type GrowthRadarAxis = {
  key: GrowthRadarAxisKey;
  label: string;
  score: number; // 0-100（大きいほど良い）
};

const clampScore = (value: number): number => Math.max(0, Math.min(100, Math.round(value)));

/** 集中量: 完了ポモ数 ÷ 週間目標（未設定は FALLBACK_WEEKLY_GOAL） */
export const computeFocusVolume = (
  pomodoroCount: number,
  weeklyPomodoroGoal: number | null,
): number => {
  const goal = weeklyPomodoroGoal ?? FALLBACK_WEEKLY_GOAL;
  if (goal <= 0) return 0;
  return clampScore((pomodoroCount / goal) * 100);
};

/** 継続: 稼働日数 ÷ 7 */
export const computeConsistency = (activeDays: number): number =>
  clampScore((activeDays / 7) * 100);

/** 集中度: byFocusLevel の加重平均（high=100 / medium=60 / low=30）。データなしは 0 */
export const computeFocusQuality = (byFocusLevel: WeekStats["byFocusLevel"]): number => {
  const totalCount = byFocusLevel.reduce((total, entry) => total + entry.count, 0);
  if (totalCount === 0) return 0;
  const weighted = byFocusLevel.reduce(
    (total, entry) => total + (FOCUS_LEVEL_WEIGHTS[entry.level] ?? 0) * entry.count,
    0,
  );
  return clampScore(weighted / totalCount);
};

/** 安定: 100 − 中断率。セッションが 1 件もない週は 0（無データを満点にしない） */
export const computeStability = (interruptionStats: WeekStats["interruptionStats"]): number => {
  const sessionCount = interruptionStats.completedCount + interruptionStats.interruptedCount;
  if (sessionCount === 0) return 0;
  return clampScore(100 - interruptionStats.interruptionRate);
};

/** 目標傾注: ゴール紐付きポモ ÷ 全ポモ（byGoal 由来）。データなしは 0 */
export const computeGoalAlignment = (byGoal: WeekStats["byGoal"]): number => {
  const totalPomodoros = byGoal.reduce((total, entry) => total + entry.pomodoroCount, 0);
  if (totalPomodoros === 0) return 0;
  const ungroupedPomodoros = byGoal
    .filter(isUngroupedGoal)
    .reduce((total, entry) => total + entry.pomodoroCount, 0);
  return clampScore(((totalPomodoros - ungroupedPomodoros) / totalPomodoros) * 100);
};

/** WeekSummary / WeekStats から成長レーダーの 5 軸（0-100）を算出する */
export const computeGrowthRadar = (
  summary: WeekSummary,
  stats: WeekStats,
  weeklyPomodoroGoal: number | null,
): GrowthRadarAxis[] => [
  {
    key: "focusVolume",
    label: "集中量",
    score: computeFocusVolume(summary.pomodoroCount, weeklyPomodoroGoal),
  },
  { key: "consistency", label: "継続", score: computeConsistency(summary.activeDays) },
  { key: "focusQuality", label: "集中度", score: computeFocusQuality(stats.byFocusLevel) },
  { key: "stability", label: "安定", score: computeStability(stats.interruptionStats) },
  { key: "goalAlignment", label: "目標傾注", score: computeGoalAlignment(stats.byGoal) },
];

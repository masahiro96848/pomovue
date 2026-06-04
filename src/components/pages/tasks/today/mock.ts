import type { WeeklyGoalProgress } from "../shared/types";

/**
 * 週間目標バナー（Issue #416）用のモック進捗。
 * weekly-goals API / 集計が未実装のため Phase5 でもモック据え置き（別フェーズで API 化）。
 */
export const buildMockWeeklyGoals = (): WeeklyGoalProgress[] => [
  {
    id: "goal-work",
    name: "仕事",
    color: "#3b82f6",
    targetPomodoros: 10,
    donePomodoros: 6,
    isAchieved: false,
  },
  {
    id: "goal-study",
    name: "学習",
    color: "#a855f7",
    targetPomodoros: 5,
    donePomodoros: 5,
    isAchieved: true,
  },
  {
    id: "goal-health",
    name: "健康",
    color: "#22c55e",
    targetPomodoros: null,
    donePomodoros: 3,
    isAchieved: false,
  },
];

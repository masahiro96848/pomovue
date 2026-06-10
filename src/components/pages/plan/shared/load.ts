import type { PlanTask } from "./task";

// 見積 pomo。未設定は最低 1 pomo として負荷に数える（タスクは最低 1 枠を占める想定）。
export const getTaskEstimate = (task: PlanTask): number => task.estimatedPomodoros ?? 1;

export type WeekProgress = {
  plannedCount: number; // 週に置いた計画タスク数
  doneCount: number; // うち完了数
  plannedPomodoros: number; // 見積 pomo 合計
  actualPomodoros: number; // 実績 pomo 合計（time_entries 由来）
  untouchedCount: number; // 手つかず（未完 & 実績 0）
};

/** 週に置かれたタスク群から計画 vs 実績の指標を集計する */
export const computeWeekProgress = (weekTasks: PlanTask[]): WeekProgress => ({
  plannedCount: weekTasks.length,
  doneCount: weekTasks.filter((task) => task.status === "done").length,
  plannedPomodoros: weekTasks.reduce((total, task) => total + getTaskEstimate(task), 0),
  actualPomodoros: weekTasks.reduce((total, task) => total + task.pomodoroCount, 0),
  untouchedCount: weekTasks.filter((task) => task.status === "todo" && task.pomodoroCount === 0)
    .length,
});

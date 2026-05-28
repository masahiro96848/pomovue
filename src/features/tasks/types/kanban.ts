import type { Task } from "@features/goals/detail/types/task";

/** カレンダー表示に必要な集計値 (ゴール / 完了 pomo 数 / 合計分) を含んだ Task */
export type KanbanTask = Task & {
  goal: { id: string; name: string; color: string | null } | null;
  pomodoroCount: number;
  totalMinutes: number;
};

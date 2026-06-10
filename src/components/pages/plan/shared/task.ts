import type { components } from "@external/api-client/generated/types";

type TaskWithStats = components["schemas"]["TaskWithStats"];
type Goal = components["schemas"]["Goal"];

// 計画ボード専用の軽量ビューモデル。
// today ドメインの CalendarTask へは依存させず（画面間 import 禁止）、計画で必要な項目だけを持つ。
export type PlanGoal = {
  id: string;
  name: string;
  color: string | null;
};

export type PlanTask = {
  id: string;
  title: string;
  status: "todo" | "done";
  priority: "high" | null;
  goalId: string | null;
  scheduledDate: string | null;
  estimatedPomodoros: number | null;
  pomodoroCount: number;
  goal: PlanGoal | null;
  // Today で時刻ブロック済み（scheduledStartTime あり）。週グリッドではドラッグ不可にする
  isTimeBlocked: boolean;
};

/** ゴール一覧を id 引きの PlanGoal マップへ変換する（タスク → ゴールの結合用） */
export const buildGoalsById = (goals: Goal[]): Record<string, PlanGoal> =>
  Object.fromEntries(
    goals.map((goal) => [goal.id, { id: goal.id, name: goal.name, color: goal.color ?? null }]),
  );

/** API の TaskWithStats を計画ボード用 PlanTask へ変換する */
export const mapToPlanTask = (
  task: TaskWithStats,
  goalsById: Record<string, PlanGoal>,
): PlanTask => ({
  id: task.id,
  title: task.title,
  status: task.status,
  priority: task.priority ?? null,
  goalId: task.goalId ?? null,
  scheduledDate: task.scheduledDate ?? null,
  estimatedPomodoros: task.estimatedPomodoros ?? null,
  pomodoroCount: task.pomodoroCount,
  goal: task.goalId ? (goalsById[task.goalId] ?? null) : null,
  isTimeBlocked: task.scheduledStartTime != null,
});

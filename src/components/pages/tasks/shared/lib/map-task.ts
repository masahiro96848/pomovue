import type { components } from "@external/api-client/generated/types";
import type { CalendarTask, TaskGoal } from "../types";

type Task = components["schemas"]["Task"];
type Goal = components["schemas"]["Goal"];

/** ゴール一覧を id 引きの TaskGoal マップへ変換する（タスク → ゴールの結合用） */
export const buildGoalsById = (goals: Goal[]): Record<string, TaskGoal> =>
  Object.fromEntries(
    goals.map((goal) => [goal.id, { id: goal.id, name: goal.name, color: goal.color ?? null }]),
  );

/**
 * API の Task をカレンダー表示用 CalendarTask へ変換する。
 * goalId からゴール情報を結合する。pomodoroCount / totalMinutes の集計は未実装のため 0 固定（Phase5 スコープ外）。
 */
export const mapTaskToCalendarTask = (
  task: Task,
  goalsById: Record<string, TaskGoal>,
): CalendarTask => ({
  id: task.id,
  title: task.title,
  description: task.description ?? null,
  status: task.status,
  priority: task.priority ?? null,
  goalId: task.goalId ?? null,
  scheduledDate: task.scheduledDate ?? null,
  scheduledStartTime: task.scheduledStartTime ?? null,
  scheduledEndTime: task.scheduledEndTime ?? null,
  estimatedPomodoros: task.estimatedPomodoros ?? null,
  addedToTodayAt: task.addedToTodayAt ?? null,
  goal: task.goalId ? (goalsById[task.goalId] ?? null) : null,
  pomodoroCount: 0,
  totalMinutes: 0,
});

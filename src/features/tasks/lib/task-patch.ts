import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "../types/kanban";

/**
 * 楽観的 UI 用に KanbanTask へ部分更新をマージする。
 * API レスポンスを待たずにローカル state を即時反映するために使用する。
 */
export const applyPartialToKanbanTask = (
  task: KanbanTask,
  partial: UpdateTaskInput,
  goals: Goal[],
): KanbanTask => {
  const next: KanbanTask = { ...task };

  if ("title" in partial && partial.title !== undefined) {
    next.title = partial.title;
  }
  if ("description" in partial) {
    next.description = partial.description ?? null;
  }
  if ("priority" in partial) {
    next.priority = partial.priority === "high" ? "high" : null;
  }
  if ("scheduledDate" in partial) {
    next.scheduledDate = partial.scheduledDate ? `${partial.scheduledDate}T00:00:00.000Z` : null;
  }
  if ("scheduledStartTime" in partial) {
    next.scheduledStartTime = partial.scheduledStartTime ?? null;
  }
  if ("scheduledEndTime" in partial) {
    next.scheduledEndTime = partial.scheduledEndTime ?? null;
  }
  if ("estimatedPomodoros" in partial) {
    next.estimatedPomodoros = partial.estimatedPomodoros ?? null;
  }
  if ("status" in partial && partial.status) {
    next.status = partial.status;
    next.completedAt =
      partial.status === "done" ? (next.completedAt ?? new Date().toISOString()) : null;
  }
  if ("goalId" in partial) {
    const goalId = partial.goalId ?? null;
    next.goalId = goalId;
    if (goalId === null) {
      next.goal = null;
    } else {
      const found = goals.find((g) => g.id === goalId);
      next.goal = found ? { id: found.id, name: found.name, color: found.color } : task.goal;
    }
  }

  return next;
};

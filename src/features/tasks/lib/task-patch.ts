import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "../types/kanban";

/**
 * 失敗時のロールバック用に「変更されたフィールドの元値」を `partial` 形式で返す。
 * 全体ロールバックではなく、フィールド単位で復元することで他の楽観的更新を巻き込まない。
 */
export const computeRevertPartial = (
  original: KanbanTask,
  partial: UpdateTaskInput,
): UpdateTaskInput => {
  const revert: UpdateTaskInput = {};
  if ("title" in partial) revert.title = original.title;
  if ("description" in partial) revert.description = original.description ?? "";
  if ("priority" in partial) {
    revert.priority = original.priority === "high" ? "high" : null;
  }
  if ("scheduledDate" in partial) {
    revert.scheduledDate = original.scheduledDate?.slice(0, 10) ?? null;
  }
  if ("scheduledStartTime" in partial) {
    revert.scheduledStartTime = original.scheduledStartTime;
  }
  if ("scheduledEndTime" in partial) {
    revert.scheduledEndTime = original.scheduledEndTime;
  }
  if ("estimatedPomodoros" in partial) {
    revert.estimatedPomodoros = original.estimatedPomodoros;
  }
  if ("status" in partial) revert.status = original.status;
  if ("goalId" in partial) revert.goalId = original.goalId;
  return revert;
};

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

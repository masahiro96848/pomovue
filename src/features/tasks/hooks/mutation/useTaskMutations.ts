"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { createTask } from "@features/goals/detail/hooks/mutation/useCreateTask";
import { deleteTask } from "@features/goals/detail/hooks/mutation/useDeleteTask";
import { updateTask } from "@features/goals/detail/hooks/mutation/useUpdateTask";
import { getActivePomodoroTaskId } from "@features/pomodoro-timer/lib/pomodoro-storage";
import { applyPartialToKanbanTask, computeRevertPartial } from "@features/tasks/lib/task-patch";

import { showErrorToast } from "@lib/api-client";

import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "@features/tasks/types/kanban";

type Params = {
  tasks: KanbanTask[];
  setTasks: React.Dispatch<React.SetStateAction<KanbanTask[]>>;
  detailTask: KanbanTask | null;
  setDetailTask: React.Dispatch<React.SetStateAction<KanbanTask | null>>;
  goals: Goal[];
  loadTasks: () => Promise<void>;
};

export type TaskMutations = {
  updateField: (taskId: string, partial: UpdateTaskInput) => Promise<void>;
  toggleStatus: (taskId: string) => Promise<void>;
  remove: (taskId: string) => Promise<void>;
  move: (taskId: string, newDateStr: string, newStartHourMinute: string) => Promise<void>;
  resize: (taskId: string, newEndHourMinute: string) => Promise<void>;
  scheduleFromSidebar: (
    taskId: string,
    dateStr: string,
    startHourMinute: string,
    estimatedPomodoros: number | null,
  ) => Promise<void>;
  unschedule: (taskId: string) => Promise<void>;
  createOrUpdate: (
    editingTask: KanbanTask | null,
    formData: UpdateTaskInput,
  ) => Promise<{ ok: boolean }>;
};

const MINUTES_PER_POMODORO = 30;
const MOVE_DEFAULT_DURATION_MS = MINUTES_PER_POMODORO * 60 * 1000;

/**
 * タスク変更系のロジックを集約したフック。
 * すべて楽観的更新 → 失敗時ロールバック + エラートーストの流れに統一する。
 */
export const useTaskMutations = ({
  tasks,
  setTasks,
  detailTask,
  setDetailTask,
  goals,
  loadTasks,
}: Params): TaskMutations => {
  const applyOptimistic = useCallback(
    (taskId: string, partial: UpdateTaskInput) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? applyPartialToKanbanTask(t, partial, goals) : t)),
      );
      setDetailTask((prev) =>
        prev && prev.id === taskId ? applyPartialToKanbanTask(prev, partial, goals) : prev,
      );
    },
    [goals, setTasks, setDetailTask],
  );

  const updateField = useCallback(
    async (taskId: string, partial: UpdateTaskInput): Promise<void> => {
      const original = tasks.find((t) => t.id === taskId);
      if (!original) return;

      applyOptimistic(taskId, partial);

      try {
        await updateTask(taskId, partial);
      } catch (e: unknown) {
        // フィールド単位でロールバック（他の楽観的更新を巻き込まない）
        const revert = computeRevertPartial(original, partial);
        applyOptimistic(taskId, revert);
        showErrorToast(e, "タスクの更新に失敗しました");
      }
    },
    [tasks, applyOptimistic],
  );

  const toggleStatus = useCallback(
    async (taskId: string): Promise<void> => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextStatus = target.status === "done" ? "todo" : "done";
      await updateField(taskId, { status: nextStatus });
    },
    [tasks, updateField],
  );

  const remove = useCallback(
    async (taskId: string): Promise<void> => {
      if (getActivePomodoroTaskId() === taskId) {
        toast.error("ポモドーロ実行中のタスクは削除できません");
        return;
      }
      setDetailTask(null);
      try {
        await deleteTask(taskId);
        toast.success("タスクを削除しました");
        await loadTasks();
      } catch (e: unknown) {
        showErrorToast(e, "タスクの削除に失敗しました");
      }
    },
    [setDetailTask, loadTasks],
  );

  const move = useCallback(
    async (taskId: string, newDateStr: string, newStartHourMinute: string): Promise<void> => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;

      const oldStart = target.scheduledStartTime ? new Date(target.scheduledStartTime) : null;
      const oldEnd = target.scheduledEndTime ? new Date(target.scheduledEndTime) : null;
      const durationMs =
        oldStart && oldEnd ? oldEnd.getTime() - oldStart.getTime() : MOVE_DEFAULT_DURATION_MS;

      const newStart = new Date(`${newDateStr}T${newStartHourMinute}:00`);
      const newEnd = new Date(newStart.getTime() + durationMs);

      const sameTime =
        target.scheduledStartTime === newStart.toISOString() &&
        target.scheduledEndTime === newEnd.toISOString();
      if (sameTime) return;

      await updateField(taskId, {
        scheduledDate: newDateStr,
        scheduledStartTime: newStart.toISOString(),
        scheduledEndTime: newEnd.toISOString(),
      });
    },
    [tasks, updateField],
  );

  const resize = useCallback(
    async (taskId: string, newEndHourMinute: string): Promise<void> => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target || !target.scheduledStartTime || !target.scheduledDate) return;

      const dateStr = target.scheduledDate.slice(0, 10);
      const newEnd = new Date(`${dateStr}T${newEndHourMinute}:00`);
      const start = new Date(target.scheduledStartTime);
      // 最小 30 分（1 ポモドーロ）を確保
      const minEnd = new Date(start.getTime() + MOVE_DEFAULT_DURATION_MS);
      const effectiveEnd = newEnd < minEnd ? minEnd : newEnd;

      if (target.scheduledEndTime === effectiveEnd.toISOString()) return;

      await updateField(taskId, { scheduledEndTime: effectiveEnd.toISOString() });
    },
    [tasks, updateField],
  );

  const scheduleFromSidebar = useCallback(
    async (
      taskId: string,
      dateStr: string,
      startHourMinute: string,
      estimatedPomodoros: number | null,
    ): Promise<void> => {
      const durationMinutes =
        estimatedPomodoros && estimatedPomodoros > 0
          ? estimatedPomodoros * MINUTES_PER_POMODORO
          : MINUTES_PER_POMODORO;

      const start = new Date(`${dateStr}T${startHourMinute}:00`);
      const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

      const partial: UpdateTaskInput = {
        scheduledDate: dateStr,
        scheduledStartTime: start.toISOString(),
        scheduledEndTime: end.toISOString(),
      };
      if (estimatedPomodoros == null) {
        partial.estimatedPomodoros = 1;
      }

      await updateField(taskId, partial);
    },
    [updateField],
  );

  const unschedule = useCallback(
    async (taskId: string): Promise<void> => {
      await updateField(taskId, {
        scheduledDate: null,
        scheduledStartTime: null,
        scheduledEndTime: null,
      });
    },
    [updateField],
  );

  const createOrUpdate = useCallback(
    async (editingTask: KanbanTask | null, formData: UpdateTaskInput): Promise<{ ok: boolean }> => {
      try {
        if (editingTask) {
          await updateTask(editingTask.id, formData);
          toast.success("タスクを更新しました");
        } else {
          await createTask(formData as CreateTaskInput);
          toast.success("タスクを作成しました");
        }
        await loadTasks();
        return { ok: true };
      } catch (e: unknown) {
        showErrorToast(
          e,
          editingTask ? "タスクの更新に失敗しました" : "タスクの作成に失敗しました",
        );
        return { ok: false };
      }
    },
    [loadTasks],
  );

  return {
    updateField,
    toggleStatus,
    remove,
    move,
    resize,
    scheduleFromSidebar,
    unschedule,
    createOrUpdate,
  };
};

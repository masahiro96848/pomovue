"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { getActivePomodoroTaskId } from "@features/pomodoro-timer/lib/pomodoro-storage";
import { applyPartialToKanbanTask, computeRevertPartial } from "@features/tasks/lib/task-patch";
import { showErrorToast } from "@lib/api-client";

import { deleteTask } from "./useDeleteTask";
import { updateTask } from "./useUpdateTask";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "@features/tasks/types/kanban";

type Params = {
  tasks: KanbanTask[];
  setTasks: React.Dispatch<React.SetStateAction<KanbanTask[]>>;
  detailTask: KanbanTask | null;
  setDetailTask: React.Dispatch<React.SetStateAction<KanbanTask | null>>;
  goals: Goal[];
  onChanged?: () => void;
};

export type DetailTaskMutations = {
  updateField: (taskId: string, partial: UpdateTaskInput) => Promise<void>;
  toggleStatus: (taskId: string) => Promise<void>;
  remove: (taskId: string) => Promise<void>;
};

/**
 * ゴール詳細ページ向けのタスク変更フック。
 * フィールド単位の楽観的更新 + 失敗時ロールバックを KanbanTask の形に揃えて反映する。
 */
export const useDetailTaskMutations = ({
  tasks,
  setTasks,
  detailTask,
  setDetailTask,
  goals,
  onChanged,
}: Params): DetailTaskMutations => {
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
        onChanged?.();
      } catch (e: unknown) {
        const revert = computeRevertPartial(original, partial);
        applyOptimistic(taskId, revert);
        showErrorToast(e, "タスクの更新に失敗しました");
      }
    },
    [tasks, applyOptimistic, onChanged],
  );

  const toggleStatus = useCallback(
    async (taskId: string): Promise<void> => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextStatus = target.status === "done" ? "todo" : "done";
      await updateField(taskId, { status: nextStatus });
      if (nextStatus === "done") toast.success("タスクを完了しました");
    },
    [tasks, updateField],
  );

  const remove = useCallback(
    async (taskId: string): Promise<void> => {
      if (getActivePomodoroTaskId() === taskId) {
        toast.error("ポモドーロ実行中のタスクは削除できません");
        return;
      }
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      if (!window.confirm(`「${target.title}」を削除しますか？`)) return;

      setDetailTask(null);
      try {
        await deleteTask(taskId);
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        toast.success("タスクを削除しました");
        onChanged?.();
      } catch (e: unknown) {
        showErrorToast(e, "タスクの削除に失敗しました");
      }
    },
    [tasks, setTasks, setDetailTask, onChanged],
  );

  return { updateField, toggleStatus, remove };
};

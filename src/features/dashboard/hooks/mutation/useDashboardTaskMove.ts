import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { COLUMN_ID, TASK_STATUS } from "@features/dashboard/constants";
import { moveTask } from "@features/dashboard/hooks/mutation/useMoveTask";

import { showErrorToast } from "@lib/api-client";

import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types/dashboard";

type UseDashboardTaskMoveParams = {
  tasks: DashboardTask[];
  setTasks: React.Dispatch<React.SetStateAction<DashboardTask[]>>;
  columnDateMap: Record<string, string | undefined>;
  loadTasks: () => Promise<void>;
};

type UseDashboardTaskMoveReturn = {
  handleMoveTask: (taskId: string, toColumn: KanbanColumnId) => Promise<void>;
  handleToggleTaskStatus: (taskId: string) => Promise<void>;
};

export function useDashboardTaskMove({
  tasks,
  setTasks,
  columnDateMap,
  loadTasks,
}: UseDashboardTaskMoveParams): UseDashboardTaskMoveReturn {
  const moveVersionRef = useRef<number>(0);

  const handleMoveTask = useCallback(
    async (taskId: string, toColumn: KanbanColumnId): Promise<void> => {
      type MovePayload = {
        status?: typeof TASK_STATUS.TODO | typeof TASK_STATUS.DONE;
        scheduledDate?: string | null;
        addedToTodayAt?: string | null;
      };

      let payload: MovePayload;

      if (toColumn === COLUMN_ID.DONE) {
        payload = { status: TASK_STATUS.DONE };
      } else if (toColumn === COLUMN_ID.UNASSIGNED) {
        payload = { scheduledDate: null, addedToTodayAt: null, status: TASK_STATUS.TODO };
      } else {
        const dateStr = columnDateMap[toColumn];
        payload = {
          scheduledDate: dateStr ?? null,
          addedToTodayAt: null,
          status: TASK_STATUS.TODO,
        };
      }

      const version = ++moveVersionRef.current;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            ...payload,
            ...(toColumn === COLUMN_ID.DONE
              ? { completedAt: new Date().toISOString() }
              : { completedAt: null }),
          };
        }),
      );

      try {
        await moveTask(taskId, payload);
      } catch (e: unknown) {
        showErrorToast(e, "タスクの移動に失敗しました");
        if (moveVersionRef.current === version) {
          await loadTasks();
        }
      }
    },
    [columnDateMap, loadTasks, setTasks],
  );

  const handleToggleTaskStatus = useCallback(
    async (taskId: string): Promise<void> => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      const isDone = task.status === TASK_STATUS.DONE;
      const newStatus = isDone ? TASK_STATUS.TODO : TASK_STATUS.DONE;

      const version = ++moveVersionRef.current;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return isDone
            ? { ...t, status: newStatus, completedAt: null }
            : { ...t, status: newStatus, completedAt: new Date().toISOString() };
        }),
      );

      try {
        await moveTask(taskId, { status: newStatus });
        if (newStatus === TASK_STATUS.DONE) {
          toast.success("タスクを完了しました");
        }
      } catch (e: unknown) {
        showErrorToast(e, "ステータスの変更に失敗しました");
        if (moveVersionRef.current === version) {
          await loadTasks();
        }
      }
    },
    [tasks, loadTasks, setTasks],
  );

  return { handleMoveTask, handleToggleTaskStatus };
}

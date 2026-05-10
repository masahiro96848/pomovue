import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { COLUMN_ID, TASK_STATUS } from "@features/tasks/constants";
import { moveTask } from "@features/tasks/hooks/mutation/useMoveTask";

import { showErrorToast } from "@lib/api-client";

import type { KanbanColumnId, KanbanTask } from "@features/tasks/types/kanban";

type UseTaskMoveParams = {
  tasks: KanbanTask[];
  setTasks: React.Dispatch<React.SetStateAction<KanbanTask[]>>;
  columnDateMap: Record<string, string | undefined>;
  loadTasks: () => Promise<void>;
};

type UseTaskMoveReturn = {
  handleMoveTask: (taskId: string, toColumn: KanbanColumnId) => Promise<void>;
  handleToggleTaskStatus: (taskId: string) => Promise<void>;
};

export const useTaskMove = ({
  tasks,
  setTasks,
  columnDateMap,
  loadTasks,
}: UseTaskMoveParams): UseTaskMoveReturn => {
  const moveVersionRef = useRef<number>(0);

  const handleMoveTask = useCallback(
    async (taskId: string, toColumn: KanbanColumnId): Promise<void> => {
      const payload = buildMovePayload(toColumn, columnDateMap);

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
};

type MovePayload = {
  status: typeof TASK_STATUS.TODO | typeof TASK_STATUS.DONE;
  scheduledDate?: string | null;
  addedToTodayAt?: string | null;
};

const buildMovePayload = (
  toColumn: KanbanColumnId,
  columnDateMap: Record<string, string | undefined>,
): MovePayload => {
  if (toColumn === COLUMN_ID.DONE) {
    return { status: TASK_STATUS.DONE };
  }

  const scheduledDate = columnDateMap[toColumn] ?? null;
  const isToday = toColumn === COLUMN_ID.TODAY;

  return {
    status: TASK_STATUS.TODO,
    scheduledDate,
    addedToTodayAt: isToday ? new Date().toISOString() : null,
  };
};

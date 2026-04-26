import { useCallback } from "react";

import { showErrorToast } from "@lib/api-client";

import { TASK_STATUS } from "../constants";
import { moveTask } from "./mutation/useMoveTask";

import type { DashboardTask } from "../types/dashboard";

export function useCalendarDragDrop(
  setTasks: React.Dispatch<React.SetStateAction<DashboardTask[]>>,
  loadTasks: () => Promise<void>,
) {
  const handleDayDrop = useCallback(
    async (taskId: string, dateStr: string) => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            scheduledDate: dateStr,
            scheduledStartTime: null,
            scheduledEndTime: null,
          };
        }),
      );

      try {
        await moveTask(taskId, {
          scheduledDate: dateStr,
          scheduledStartTime: null,
          scheduledEndTime: null,
          addedToTodayAt: null,
          status: TASK_STATUS.TODO,
        });
      } catch (e) {
        showErrorToast(e, "スケジュールの変更に失敗しました");
        await loadTasks();
      }
    },
    [setTasks, loadTasks],
  );

  const handleUnschedule = useCallback(
    async (taskId: string) => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            scheduledStartTime: null,
            scheduledEndTime: null,
          };
        }),
      );

      try {
        await moveTask(taskId, {
          scheduledStartTime: null,
          scheduledEndTime: null,
        });
      } catch (e) {
        showErrorToast(e, "スケジュールの変更に失敗しました");
        await loadTasks();
      }
    },
    [setTasks, loadTasks],
  );

  return { handleDayDrop, handleUnschedule };
}

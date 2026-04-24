import { useCallback } from "react";
import { toast } from "sonner";

import { TASK_STATUS } from "../constants";
import { moveTask } from "../fetchers/moveTask";

import type { DashboardTask } from "../types";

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
        toast.error(e instanceof Error ? e.message : "スケジュールの変更に失敗しました");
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
        toast.error(e instanceof Error ? e.message : "スケジュールの変更に失敗しました");
        await loadTasks();
      }
    },
    [setTasks, loadTasks],
  );

  return { handleDayDrop, handleUnschedule };
}

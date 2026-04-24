import { useCallback } from "react";
import { toast } from "sonner";

import { START_HOUR, HOUR_HEIGHT } from "./useCalendarGrid";
import { moveTask } from "../fetchers/moveTask";

import type { DashboardTask } from "../types";

type DropTarget = {
  date: string;
  hour: number;
  minutes: number;
};

function computeEndTime(
  startHour: number,
  startMinutes: number,
  task: DashboardTask,
): { endHour: number; endMinutes: number } {
  const durationMinutes = task.estimatedPomodoros ? task.estimatedPomodoros * 25 : 60;

  let totalMinutes = startHour * 60 + startMinutes + durationMinutes;
  // cap at 22:00
  if (totalMinutes > 22 * 60) totalMinutes = 22 * 60;

  return {
    endHour: Math.floor(totalMinutes / 60),
    endMinutes: totalMinutes % 60,
  };
}

function toISODateTime(dateStr: string, hour: number, minutes: number): string {
  const h = String(hour).padStart(2, "0");
  const m = String(minutes).padStart(2, "0");
  return `${dateStr}T${h}:${m}:00.000Z`;
}

export function snapToSlot(yOffset: number): { hour: number; minutes: number } {
  const totalMinutes = Math.round((yOffset / HOUR_HEIGHT) * 60);
  const snapped = Math.round(totalMinutes / 30) * 30;
  const clamped = Math.max(0, snapped);
  return {
    hour: START_HOUR + Math.floor(clamped / 60),
    minutes: clamped % 60,
  };
}

export function useCalendarDragDrop(
  setTasks: React.Dispatch<React.SetStateAction<DashboardTask[]>>,
  loadTasks: () => Promise<void>,
) {
  const handleCalendarDrop = useCallback(
    async (taskId: string, target: DropTarget) => {
      const { date, hour, minutes } = target;
      const { endHour, endMinutes } = computeEndTime(hour, minutes, {
        estimatedPomodoros: null,
      } as DashboardTask);

      const scheduledStartTime = toISODateTime(date, hour, minutes);
      const scheduledEndTime = toISODateTime(date, endHour, endMinutes);

      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            scheduledDate: date,
            scheduledStartTime,
            scheduledEndTime,
          };
        }),
      );

      try {
        await moveTask(taskId, {
          scheduledDate: date,
          scheduledStartTime,
          scheduledEndTime,
          addedToTodayAt: null,
          status: "todo",
        });
      } catch {
        toast.error("スケジュールの変更に失敗しました");
        await loadTasks();
      }
    },
    [setTasks, loadTasks],
  );

  const handleCalendarDropWithTask = useCallback(
    async (taskId: string, target: DropTarget, task: DashboardTask) => {
      const { date, hour, minutes } = target;
      const { endHour, endMinutes } = computeEndTime(hour, minutes, task);

      const scheduledStartTime = toISODateTime(date, hour, minutes);
      const scheduledEndTime = toISODateTime(date, endHour, endMinutes);

      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            scheduledDate: date,
            scheduledStartTime,
            scheduledEndTime,
          };
        }),
      );

      try {
        await moveTask(taskId, {
          scheduledDate: date,
          scheduledStartTime,
          scheduledEndTime,
          addedToTodayAt: null,
          status: "todo",
        });
      } catch {
        toast.error("スケジュールの変更に失敗しました");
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
      } catch {
        toast.error("スケジュールの変更に失敗しました");
        await loadTasks();
      }
    },
    [setTasks, loadTasks],
  );

  return { handleCalendarDrop, handleCalendarDropWithTask, handleUnschedule };
}

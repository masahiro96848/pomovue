import { useMemo } from "react";

import type { DashboardTask } from "../types";

const HOUR_HEIGHT = 60;
const START_HOUR = 8;
const END_HOUR = 22;

export type CalendarBlockStyle = {
  top: number;
  height: number;
};

function parseTime(timeStr: string): { hours: number; minutes: number } | null {
  const match = timeStr.match(/^(\d{2}):(\d{2})/);
  if (!match) return null;
  return { hours: parseInt(match[1]!, 10), minutes: parseInt(match[2]!, 10) };
}

function getBlockStyle(task: DashboardTask): CalendarBlockStyle | null {
  if (!task.scheduledStartTime) return null;

  const start = parseTime(task.scheduledStartTime);
  if (!start) return null;

  const startMinutes = (start.hours - START_HOUR) * 60 + start.minutes;
  const top = (startMinutes / 60) * HOUR_HEIGHT;

  let durationMinutes = 60; // default 1 hour
  if (task.scheduledEndTime) {
    const end = parseTime(task.scheduledEndTime);
    if (end) {
      durationMinutes = (end.hours - start.hours) * 60 + (end.minutes - start.minutes);
      if (durationMinutes < 15) durationMinutes = 15;
    }
  } else if (task.estimatedPomodoros) {
    durationMinutes = task.estimatedPomodoros * 25;
  }

  const height = (durationMinutes / 60) * HOUR_HEIGHT;

  return { top, height };
}

export function useCalendarGrid(tasks: DashboardTask[]) {
  return useMemo(() => {
    const scheduledTasks: DashboardTask[] = [];
    const dateOnlyTasks: DashboardTask[] = [];
    const unscheduledTasks: DashboardTask[] = [];

    for (const task of tasks) {
      if (task.scheduledStartTime) {
        scheduledTasks.push(task);
      } else if (task.scheduledDate) {
        dateOnlyTasks.push(task);
      } else {
        unscheduledTasks.push(task);
      }
    }

    return { scheduledTasks, dateOnlyTasks, unscheduledTasks, getBlockStyle };
  }, [tasks]);
}

export { HOUR_HEIGHT, START_HOUR, END_HOUR };

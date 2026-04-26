import { useMemo } from "react";

import { DAY_LABELS_JA } from "@features/dashboard/constants";

import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types/dashboard";

export type WeeklyColumn = {
  id: KanbanColumnId;
  label: string;
  dateStr?: string | undefined;
  tasks: DashboardTask[];
  isToday: boolean;
  isPast: boolean;
};

function toLocalDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDayLabel(date: Date, isToday: boolean): string {
  const dayOfWeek = DAY_LABELS_JA[date.getDay()] ?? "";
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (isToday) return `今日 ${m}/${d}（${dayOfWeek}）`;
  return `${m}/${d}（${dayOfWeek}）`;
}

function getColumnIdForDate(date: Date): KanbanColumnId {
  const dayNames: KanbanColumnId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const dayOfWeek = date.getDay();
  return dayNames[dayOfWeek === 0 ? 6 : dayOfWeek - 1]!;
}

export function useWeeklyKanban(tasks: DashboardTask[]): WeeklyColumn[] {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = toLocalDateString(today);

    // Generate today + 2 future days = 3 day columns
    const dayDates: Date[] = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      dayDates.push(d);
    }
    const dayDateStrings = dayDates.map(toLocalDateString);

    const unassigned: DashboardTask[] = [];
    const dayBuckets: DashboardTask[][] = [[], [], []];
    const done: DashboardTask[] = [];

    for (const task of tasks) {
      if (task.status === "done") {
        const completedDate = task.completedAt?.slice(0, 10);
        if (completedDate === todayStr) {
          done.push(task);
        }
        continue;
      }

      if (!task.scheduledDate) {
        unassigned.push(task);
        continue;
      }

      const dateStr = task.scheduledDate.slice(0, 10);
      const dayIndex = dayDateStrings.indexOf(dateStr);
      if (dayIndex >= 0) {
        dayBuckets[dayIndex]!.push(task);
        continue;
      }

      unassigned.push(task);
    }

    const columns: WeeklyColumn[] = [
      {
        id: "unassigned",
        label: "未割当",
        tasks: unassigned,
        isToday: false,
        isPast: false,
      },
    ];

    dayDates.forEach((date, i) => {
      columns.push({
        id: i === 0 ? "today" : getColumnIdForDate(date),
        label: formatDayLabel(date, i === 0),
        dateStr: dayDateStrings[i],
        tasks: dayBuckets[i]!,
        isToday: i === 0,
        isPast: false,
      });
    });

    columns.push({
      id: "done",
      label: "完了",
      tasks: done,
      isToday: false,
      isPast: false,
    });

    return columns;
  }, [tasks]);
}

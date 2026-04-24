import { useMemo } from "react";

import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types";

export type WeeklyColumn = {
  id: KanbanColumnId;
  label: string;
  tasks: DashboardTask[];
  isToday: boolean;
  isPast: boolean;
};

const DAY_COLUMN_IDS: KanbanColumnId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const DAY_LABELS: Record<string, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getWeekDates(today: Date): { dates: Map<KanbanColumnId, Date> } {
  const day = today.getDay();
  const mondayOffset = day === 0 ? 6 : day - 1;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const dates = new Map<KanbanColumnId, Date>();
  DAY_COLUMN_IDS.forEach((id, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.set(id, d);
  });

  return { dates };
}

function assignColumn(task: DashboardTask, weekDates: Map<KanbanColumnId, Date>): KanbanColumnId {
  if (!task.scheduledDate) {
    return "unassigned";
  }

  const dateStr = task.scheduledDate.slice(0, 10);
  const scheduled = new Date(dateStr + "T00:00:00");

  for (const [columnId, date] of weekDates) {
    if (isSameDay(scheduled, date)) {
      return columnId;
    }
  }

  return "unassigned";
}

export function useWeeklyKanban(tasks: DashboardTask[]): WeeklyColumn[] {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { dates } = getWeekDates(today);

    const columnOrder: KanbanColumnId[] = ["unassigned", ...DAY_COLUMN_IDS];
    const buckets = new Map<KanbanColumnId, DashboardTask[]>();
    columnOrder.forEach((id) => buckets.set(id, []));

    for (const task of tasks) {
      const col = assignColumn(task, dates);
      buckets.get(col)!.push(task);
    }

    let todayColumnId: KanbanColumnId | null = null;
    for (const [id, date] of dates) {
      if (isSameDay(date, today)) {
        todayColumnId = id;
        break;
      }
    }

    return columnOrder.map((id) => {
      let label: string;
      let isPast = false;

      if (id === "unassigned") {
        label = "未割当";
      } else {
        const date = dates.get(id)!;
        const dayLabel = DAY_LABELS[id] ?? "";
        const m = date.getMonth() + 1;
        const d = date.getDate();
        label = `${dayLabel} ${m}/${d}`;
        isPast = date < today;
      }

      return {
        id,
        label,
        tasks: buckets.get(id)!,
        isToday: id === todayColumnId,
        isPast,
      };
    });
  }, [tasks]);
}

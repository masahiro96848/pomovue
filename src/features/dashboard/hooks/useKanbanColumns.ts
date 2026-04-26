import { useMemo } from "react";

import { extractDateStr } from "../constants";

import type { DashboardTask, KanbanColumnId } from "../types/dashboard";

export type KanbanColumn = {
  id: KanbanColumnId;
  label: string;
  tasks: DashboardTask[];
  isToday: boolean;
  isPast: boolean;
};

const DAY_COLUMN_IDS: KanbanColumnId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const DAY_LABELS: Record<string, string> = {
  mon: "月",
  tue: "火",
  wed: "水",
  thu: "木",
  fri: "金",
  sat: "土",
  sun: "日",
};

export function toLocalDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getWeekDates(today: Date): { start: Date; dates: Map<KanbanColumnId, Date> } {
  const day = today.getDay();
  // 月曜始まり: 0(日) → 6, 1(月) → 0, ..., 6(土) → 5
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

  return { start: monday, dates };
}

export function getWeekDateStrings(today: Date): Record<string, string> {
  const { dates } = getWeekDates(today);
  const result: Record<string, string> = {};
  dates.forEach((d, id) => {
    result[id] = toLocalDateString(d);
  });
  return result;
}

export function getNextMondayString(today: Date): string {
  const { dates } = getWeekDates(today);
  const sunday = dates.get("sun")!;
  const nextMonday = new Date(sunday);
  nextMonday.setDate(sunday.getDate() + 1);
  return toLocalDateString(nextMonday);
}

function formatDateLabel(columnId: string, date: Date): string {
  const dayLabel = DAY_LABELS[columnId] ?? "";
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${dayLabel} ${m}/${d}`;
}

function assignColumn(
  task: DashboardTask,
  today: Date,
  weekDates: Map<KanbanColumnId, Date>,
  nextMonday: Date,
): KanbanColumnId {
  // 1. 今日完了 → 完了カラム
  if (task.status === "done" && task.completedAt) {
    const completedDate = new Date(task.completedAt);
    if (isSameDay(completedDate, today)) {
      return "done";
    }
  }

  // 2. 今日に追加 → 今日カラム
  if (task.addedToTodayAt) {
    const addedDate = new Date(task.addedToTodayAt);
    if (isSameDay(addedDate, today)) {
      return "today";
    }
  }

  // 3. scheduledDate → 該当する曜日カラム or 来週
  if (task.scheduledDate) {
    const dateStr = extractDateStr(task.scheduledDate)!;
    const scheduled = new Date(dateStr + "T00:00:00");

    for (const [columnId, date] of weekDates) {
      if (isSameDay(scheduled, date)) {
        return columnId;
      }
    }

    // 来週月曜以降なら来週カラム
    if (scheduled >= nextMonday) {
      return "next_week";
    }
  }

  // デフォルト: 今日の曜日カラム
  const todayDayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;
  return DAY_COLUMN_IDS[todayDayIndex]!;
}

export function useKanbanColumns(tasks: DashboardTask[]): KanbanColumn[] {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { dates } = getWeekDates(today);

    const sunday = dates.get("sun")!;
    const nextMonday = new Date(sunday);
    nextMonday.setDate(sunday.getDate() + 1);

    const columnOrder: KanbanColumnId[] = ["today", "done", ...DAY_COLUMN_IDS, "next_week"];
    const buckets = new Map<KanbanColumnId, DashboardTask[]>();
    columnOrder.forEach((id) => buckets.set(id, []));

    for (const task of tasks) {
      const col = assignColumn(task, today, dates, nextMonday);
      buckets.get(col)!.push(task);
    }

    // 今日がどの曜日カラムに対応するか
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

      if (id === "today") {
        const dayName = todayColumnId ? (DAY_LABELS[todayColumnId] ?? "") : "";
        const m = today.getMonth() + 1;
        const d = today.getDate();
        label = `今日（${dayName} ${m}/${d}）`;
      } else if (id === "done") {
        label = "完了";
      } else if (id === "next_week") {
        const m = nextMonday.getMonth() + 1;
        const d = nextMonday.getDate();
        label = `来週 ${m}/${d}~`;
      } else {
        const date = dates.get(id)!;
        label = formatDateLabel(id, date);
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

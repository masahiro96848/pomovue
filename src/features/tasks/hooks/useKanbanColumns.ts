import { useMemo } from "react";

import { extractDateStr, isSameDay, toDateString } from "@shared/lib/date";

import { COLUMN_ID, DAY_COLUMN_IDS, DAY_COLUMN_LABELS, TASK_STATUS } from "../constants";

import type { KanbanColumnId, KanbanTask } from "../types/kanban";

export type KanbanColumn = {
  id: KanbanColumnId;
  label: string;
  tasks: KanbanTask[];
  isToday: boolean;
  isPast: boolean;
};

const getWeekDates = (today: Date): { start: Date; dates: Map<KanbanColumnId, Date> } => {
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
};

export const getWeekDateStrings = (today: Date): Record<string, string> => {
  const { dates } = getWeekDates(today);
  const result: Record<string, string> = {};
  dates.forEach((d, id) => {
    result[id] = toDateString(d);
  });
  return result;
};

export const getNextMondayString = (today: Date): string => {
  const { dates } = getWeekDates(today);
  const sunday = dates.get(COLUMN_ID.SUN) ?? today;
  const nextMonday = new Date(sunday);
  nextMonday.setDate(sunday.getDate() + 1);
  return toDateString(nextMonday);
};

const formatDateLabel = (columnId: string, date: Date): string => {
  const dayLabel = DAY_COLUMN_LABELS[columnId] ?? "";
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${dayLabel} ${m}/${d}`;
};

/** getDay() → DAY_COLUMN_IDS のインデックスに変換（月=0, ..., 日=6） */
const dayIndexToColumnId = (dayOfWeek: number): KanbanColumnId => {
  const index = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  return DAY_COLUMN_IDS[index] ?? COLUMN_ID.MON;
};

const assignColumn = (
  task: KanbanTask,
  today: Date,
  weekDates: Map<KanbanColumnId, Date>,
  nextMonday: Date,
): KanbanColumnId => {
  // 1. 今日完了 → 完了カラム
  if (task.status === TASK_STATUS.DONE && task.completedAt) {
    const completedDate = new Date(task.completedAt);
    if (isSameDay(completedDate, today)) {
      return COLUMN_ID.DONE;
    }
  }

  // 2. 今日に追加 → 今日カラム
  if (task.addedToTodayAt) {
    const addedDate = new Date(task.addedToTodayAt);
    if (isSameDay(addedDate, today)) {
      return COLUMN_ID.TODAY;
    }
  }

  // 3. scheduledDate → 該当する曜日カラム or 来週
  if (task.scheduledDate) {
    const dateStr = extractDateStr(task.scheduledDate);
    if (!dateStr) return dayIndexToColumnId(today.getDay());
    const scheduled = new Date(dateStr + "T00:00:00");

    for (const [columnId, date] of weekDates) {
      if (isSameDay(scheduled, date)) {
        return columnId;
      }
    }

    // 来週月曜以降なら来週カラム
    if (scheduled >= nextMonday) {
      return COLUMN_ID.NEXT_WEEK;
    }
  }

  // デフォルト: 今日の曜日カラム
  return dayIndexToColumnId(today.getDay());
};

export const useKanbanColumns = (tasks: KanbanTask[]): KanbanColumn[] => {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { dates } = getWeekDates(today);

    const sunday = dates.get(COLUMN_ID.SUN) ?? today;
    const nextMonday = new Date(sunday);
    nextMonday.setDate(sunday.getDate() + 1);

    const columnOrder: KanbanColumnId[] = [
      COLUMN_ID.TODAY,
      COLUMN_ID.DONE,
      ...DAY_COLUMN_IDS,
      COLUMN_ID.NEXT_WEEK,
    ];
    const buckets = new Map<KanbanColumnId, KanbanTask[]>();
    columnOrder.forEach((id) => buckets.set(id, []));

    for (const task of tasks) {
      const col = assignColumn(task, today, dates, nextMonday);
      buckets.get(col)?.push(task);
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

      if (id === COLUMN_ID.TODAY) {
        const dayName = todayColumnId ? (DAY_COLUMN_LABELS[todayColumnId] ?? "") : "";
        const m = today.getMonth() + 1;
        const d = today.getDate();
        label = `今日（${dayName} ${m}/${d}）`;
      } else if (id === COLUMN_ID.DONE) {
        label = "完了";
      } else if (id === COLUMN_ID.NEXT_WEEK) {
        const m = nextMonday.getMonth() + 1;
        const d = nextMonday.getDate();
        label = `来週 ${m}/${d}~`;
      } else {
        const date = dates.get(id) ?? today;
        label = formatDateLabel(id, date);
        isPast = date < today;
      }

      return {
        id,
        label,
        tasks: buckets.get(id) ?? [],
        isToday: id === todayColumnId,
        isPast,
      };
    });
  }, [tasks]);
};

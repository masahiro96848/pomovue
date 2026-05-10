import { useMemo } from "react";

import { extractDateStr, isSameDay, toDateString } from "@shared/lib/date";

import { COLUMN_ID, DAY_COLUMN_IDS, DAY_COLUMN_LABELS, TASK_STATUS } from "../constants";

import type { KanbanColumnId, KanbanTask } from "../types/kanban";

export type WeekColumn = {
  id: KanbanColumnId;
  label: string;
  dateStr?: string | undefined;
  tasks: KanbanTask[];
  isToday: boolean;
  isPast: boolean;
};

const getWeekDates = (today: Date): { dates: Map<KanbanColumnId, Date> } => {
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
};

export const getWeekDateStrings = (today: Date): Record<string, string> => {
  const { dates } = getWeekDates(today);
  const result: Record<string, string> = {};
  dates.forEach((d, id) => {
    result[id] = toDateString(d);
  });
  return result;
};

const formatDateLabel = (columnId: string, date: Date): string => {
  const dayLabel = DAY_COLUMN_LABELS[columnId] ?? "";
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${m}/${d}(${dayLabel})`;
};

/** getDay() → DAY_COLUMN_IDS のインデックスに変換（月=0, ..., 日=6） */
const dayIndexToColumnId = (dayOfWeek: number): KanbanColumnId => {
  const index = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  return DAY_COLUMN_IDS[index] ?? COLUMN_ID.MON;
};

const assignWeekColumn = (
  task: KanbanTask,
  today: Date,
  weekDates: Map<KanbanColumnId, Date>,
): KanbanColumnId | null => {
  // 完了タスクは Week では表示しない
  if (task.status === TASK_STATUS.DONE) return null;

  // scheduledDate があれば該当する曜日カラムに割り当て
  if (task.scheduledDate) {
    const dateStr = extractDateStr(task.scheduledDate);
    if (!dateStr) return dayIndexToColumnId(today.getDay());
    const scheduled = new Date(dateStr + "T00:00:00");

    for (const [columnId, date] of weekDates) {
      if (isSameDay(scheduled, date)) {
        return columnId;
      }
    }

    // 今週の範囲外は表示しない
    return null;
  }

  // scheduledDate なし → 今日の曜日カラムに配置
  return dayIndexToColumnId(today.getDay());
};

export const useWeekKanban = (tasks: KanbanTask[]): WeekColumn[] => {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { dates } = getWeekDates(today);

    const columnOrder: KanbanColumnId[] = [...DAY_COLUMN_IDS];
    const buckets = new Map<KanbanColumnId, KanbanTask[]>();
    columnOrder.forEach((id) => buckets.set(id, []));

    for (const task of tasks) {
      const col = assignWeekColumn(task, today, dates);
      if (col) {
        buckets.get(col)?.push(task);
      }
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
      const date = dates.get(id) ?? today;

      return {
        id,
        label: formatDateLabel(id, date),
        dateStr: toDateString(date),
        tasks: buckets.get(id) ?? [],
        isToday: id === todayColumnId,
        isPast: date < today,
      };
    });
  }, [tasks]);
};

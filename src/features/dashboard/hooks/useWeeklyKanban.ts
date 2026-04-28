import { useMemo } from "react";

import { DAY_LABELS_JA, toDateString } from "@shared/lib/date";

import { COLUMN_ID, DAY_COLUMN_IDS, TASK_STATUS } from "../constants";

import type { DashboardTask, KanbanColumnId } from "../types/dashboard";

export type WeeklyColumn = {
  id: KanbanColumnId;
  label: string;
  dateStr?: string | undefined;
  tasks: DashboardTask[];
  isToday: boolean;
  isPast: boolean;
};

function formatDayLabel(date: Date, isToday: boolean): string {
  const dayOfWeek = DAY_LABELS_JA[date.getDay()] ?? "";
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (isToday) return `今日 ${m}/${d}（${dayOfWeek}）`;
  return `${m}/${d}（${dayOfWeek}）`;
}

/** getDay() → DAY_COLUMN_IDS のカラムIDに変換 */
function getColumnIdForDate(date: Date): KanbanColumnId {
  const dayOfWeek = date.getDay();
  return DAY_COLUMN_IDS[dayOfWeek === 0 ? 6 : dayOfWeek - 1] ?? COLUMN_ID.MON;
}

export function useWeeklyKanban(tasks: DashboardTask[]): WeeklyColumn[] {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = toDateString(today);

    // 今日 + 2日先 = 3日分のカラムを生成
    const dayDates: Date[] = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      dayDates.push(d);
    }
    const dayDateStrings = dayDates.map(toDateString);

    const unassigned: DashboardTask[] = [];
    const dayBuckets: DashboardTask[][] = [[], [], []];
    const done: DashboardTask[] = [];

    for (const task of tasks) {
      if (task.status === TASK_STATUS.DONE) {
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
        dayBuckets[dayIndex]?.push(task);
        continue;
      }

      unassigned.push(task);
    }

    const columns: WeeklyColumn[] = [
      {
        id: COLUMN_ID.UNASSIGNED,
        label: "未割当",
        tasks: unassigned,
        isToday: false,
        isPast: false,
      },
    ];

    dayDates.forEach((date, i) => {
      columns.push({
        id: i === 0 ? COLUMN_ID.TODAY : getColumnIdForDate(date),
        label: formatDayLabel(date, i === 0),
        dateStr: dayDateStrings[i],
        tasks: dayBuckets[i] ?? [],
        isToday: i === 0,
        isPast: false,
      });
    });

    columns.push({
      id: COLUMN_ID.DONE,
      label: "完了",
      tasks: done,
      isToday: false,
      isPast: false,
    });

    return columns;
  }, [tasks]);
}

import { useMemo } from "react";

import { DAY_LABELS_JA, toDateString } from "@shared/lib/date";

import { COLUMN_ID, TASK_STATUS } from "../constants";

import type { KanbanTask } from "../types/kanban";

export type TodayColumn = {
  id: typeof COLUMN_ID.TODAY | typeof COLUMN_ID.DONE;
  label: string;
  dateStr?: string | undefined;
  tasks: KanbanTask[];
  isToday: boolean;
  isPast: boolean;
};

export const useTodayKanban = (tasks: KanbanTask[]): TodayColumn[] => {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = toDateString(today);

    const dayOfWeek = DAY_LABELS_JA[today.getDay()] ?? "";
    const m = today.getMonth() + 1;
    const d = today.getDate();

    const todayTasks: KanbanTask[] = [];
    const doneTasks: KanbanTask[] = [];

    for (const task of tasks) {
      if (task.status === TASK_STATUS.DONE) {
        const completedDate = task.completedAt?.slice(0, 10);
        if (completedDate === todayStr) {
          doneTasks.push(task);
        }
        continue;
      }

      // 今日に予定されているタスク、または addedToTodayAt が今日のタスク
      const scheduledDate = task.scheduledDate?.slice(0, 10);
      const addedDate = task.addedToTodayAt?.slice(0, 10);

      if (scheduledDate === todayStr || addedDate === todayStr) {
        todayTasks.push(task);
      }
    }

    return [
      {
        id: COLUMN_ID.TODAY as typeof COLUMN_ID.TODAY,
        label: `今日（${dayOfWeek} ${m}/${d}）`,
        dateStr: todayStr,
        tasks: todayTasks,
        isToday: true,
        isPast: false,
      },
      {
        id: COLUMN_ID.DONE as typeof COLUMN_ID.DONE,
        label: "完了",
        tasks: doneTasks,
        isToday: false,
        isPast: false,
      },
    ];
  }, [tasks]);
};

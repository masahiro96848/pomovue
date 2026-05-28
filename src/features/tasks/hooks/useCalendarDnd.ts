"use client";

import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useCallback } from "react";

import { snapPxToHourMinute } from "@features/tasks/lib/snap-time";
import { getTopPxFromStartTime } from "@features/tasks/lib/time-grid";

import type { DayDroppableData } from "../components/ui/today-calendar/DayEventsColumn";
import {
  SIDEPANEL_DROPPABLE_ID,
  type SidePanelDroppableData,
} from "../components/ui/today-calendar/SidePanel";
import type { TaskBlockDragData } from "../components/ui/today-calendar/TaskBlock";
import type { SidebarTaskDragData } from "../components/ui/today-calendar/TaskChip";

type Params = {
  onMoveTask: (taskId: string, dateStr: string, startHourMinute: string) => void;
  onResizeTask: (taskId: string, endHourMinute: string) => void;
  onScheduleFromSidebar: (
    taskId: string,
    dateStr: string,
    startHourMinute: string,
    estimatedPomodoros: number | null,
  ) => void;
  onUnscheduleTask: (taskId: string) => void;
};

/**
 * カレンダーの D&D 周りを集約するフック。
 *
 * 3 種類の DnD を 1 つの onDragEnd でハンドル:
 *   - move        : カレンダー → カレンダー（時刻 / 日 変更）
 *   - resize      : カレンダー内のリサイズ
 *   - schedule-from-sidebar : サイドバー → カレンダー（新規スケジュール）
 *   + サイドバーへの drop は move を上書きして「予定解除」へ振り替え
 */
export const useCalendarDnd = ({
  onMoveTask,
  onResizeTask,
  onScheduleFromSidebar,
  onUnscheduleTask,
}: Params) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent): void => {
      const { active, over, delta } = event;
      const rawData = active.data.current as TaskBlockDragData | SidebarTaskDragData | undefined;
      if (!rawData) return;

      // ----- サイドバーからカレンダーへドロップ -----
      if (rawData.kind === "schedule-from-sidebar") {
        const overData = over?.data.current as DayDroppableData | undefined;
        if (!overData) return;
        const dropRect = active.rect.current.translated;
        const overEl = document.querySelector<HTMLDivElement>(
          `[data-day-id="${overData.dateStr}"]`,
        );
        if (!dropRect || !overEl) return;
        const overRect = overEl.getBoundingClientRect();
        const offsetY = dropRect.top - overRect.top;
        const startHM = snapPxToHourMinute(offsetY);
        onScheduleFromSidebar(
          rawData.taskId,
          overData.dateStr,
          startHM,
          rawData.estimatedPomodoros,
        );
        return;
      }

      // ----- カレンダー内のタスク移動・リサイズ -----
      const data = rawData;
      if (!data.task.scheduledStartTime) return;

      if (data.kind === "move") {
        // サイドバーへドロップ → 予定解除
        const overSidePanel = over?.data.current as SidePanelDroppableData | undefined;
        if (over?.id === SIDEPANEL_DROPPABLE_ID && overSidePanel?.kind === "sidepanel") {
          onUnscheduleTask(data.task.id);
          return;
        }

        const overData = over?.data.current as DayDroppableData | undefined;
        const targetDateStr = overData?.dateStr ?? data.task.scheduledDate?.slice(0, 10);
        if (!targetDateStr) return;

        const oldTop = getTopPxFromStartTime(data.task.scheduledStartTime);
        const newStartHM = snapPxToHourMinute(oldTop + delta.y);
        onMoveTask(data.task.id, targetDateStr, newStartHM);
        return;
      }

      if (data.kind === "resize" && data.task.scheduledEndTime) {
        const oldEndTop = getTopPxFromStartTime(data.task.scheduledEndTime);
        const newEndHM = snapPxToHourMinute(oldEndTop + delta.y);
        onResizeTask(data.task.id, newEndHM);
      }
    },
    [onMoveTask, onResizeTask, onScheduleFromSidebar, onUnscheduleTask],
  );

  return { sensors, handleDragEnd };
};

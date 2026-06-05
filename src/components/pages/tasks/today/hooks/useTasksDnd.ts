import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useCallback } from "react";

import { snapPxToHourMinute } from "../../shared/lib/snap-time";
import { getTopPxFromStartTime } from "../../shared/lib/time-grid";

import type { DayDroppableData } from "../ui/DayEventsColumn";
import type { InboxTaskDragData } from "../ui/InboxPanel";
import type { TaskBlockDragData } from "../ui/TaskBlock";

type Params = {
  onMoveTask: (taskId: string, dateStr: string, startHourMinute: string) => void;
  onResizeTask: (taskId: string, endHourMinute: string) => void;
  onScheduleFromInbox: (
    taskId: string,
    dateStr: string,
    startHourMinute: string,
    estimatedPomodoros: number | null,
  ) => void;
};

/**
 * Today カレンダーの D&D を集約するフック。
 * 1 つの onDragEnd で 3 種類を振り分ける:
 *   - move   : カレンダー → カレンダー（日付 / 時刻の変更。日付はドロップ先カラムから決定）
 *   - resize : カレンダー内ブロックの長さ変更
 *   - inbox  : インボックス → カレンダー（ドロップ位置から開始時刻を決めて新規スケジュール）
 */
export const useTasksDnd = ({ onMoveTask, onResizeTask, onScheduleFromInbox }: Params) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent): void => {
      const { active, over, delta } = event;
      const data = active.data.current as TaskBlockDragData | InboxTaskDragData | undefined;
      if (!data) return;

      // ----- インボックス → カレンダー -----
      if (data.kind === "inbox") {
        const overData = over?.data.current as DayDroppableData | undefined;
        if (overData?.kind !== "day-column") return;

        const dropRect = active.rect.current.translated;
        const overEl = document.querySelector<HTMLDivElement>(
          `[data-day-id="${overData.dateStr}"]`,
        );
        if (!dropRect || !overEl) return;

        const offsetY = dropRect.top - overEl.getBoundingClientRect().top;
        onScheduleFromInbox(
          data.taskId,
          overData.dateStr,
          snapPxToHourMinute(offsetY),
          data.estimatedPomodoros,
        );
        return;
      }

      // ----- カレンダー内の移動・リサイズ -----
      if (!data.task.scheduledStartTime) return;

      if (data.kind === "move") {
        const overData = over?.data.current as DayDroppableData | undefined;
        const targetDateStr = overData?.dateStr ?? data.task.scheduledDate?.slice(0, 10);
        if (!targetDateStr) return;

        const oldTop = getTopPxFromStartTime(data.task.scheduledStartTime);
        onMoveTask(data.task.id, targetDateStr, snapPxToHourMinute(oldTop + delta.y));
        return;
      }

      if (data.kind === "resize" && data.task.scheduledEndTime) {
        const oldEndTop = getTopPxFromStartTime(data.task.scheduledEndTime);
        onResizeTask(data.task.id, snapPxToHourMinute(oldEndTop + delta.y));
      }
    },
    [onMoveTask, onResizeTask, onScheduleFromInbox],
  );

  return { sensors, handleDragEnd };
};

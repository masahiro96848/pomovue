import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useCallback } from "react";

import type { PlanDayDropData, PlanTaskDragData, PlanUnscheduleDropData } from "../shared/dnd";

type Params = {
  onAssignDate: (taskId: string, dateStr: string) => void;
  onUnschedule: (taskId: string) => void;
};

/**
 * 計画ボードの D&D を集約するフック。
 * タスクを日カラムへドロップ → scheduledDate を割当 / 供給レールへ戻す → 未計画化。
 */
export const usePlanDnd = ({ onAssignDate, onUnschedule }: Params) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent): void => {
      const { active, over } = event;
      const data = active.data.current as PlanTaskDragData | undefined;
      if (data?.kind !== "plan-task") return;

      const overData = over?.data.current as PlanDayDropData | PlanUnscheduleDropData | undefined;
      if (!overData) return;

      if (overData.kind === "plan-day") {
        if (data.fromDate === overData.dateStr) return; // 同じ日 → 変化なし
        onAssignDate(data.taskId, overData.dateStr);
        return;
      }

      if (overData.kind === "plan-unschedule") {
        if (data.fromDate === null) return; // 既に未計画
        onUnschedule(data.taskId);
      }
    },
    [onAssignDate, onUnschedule],
  );

  return { sensors, handleDragEnd };
};

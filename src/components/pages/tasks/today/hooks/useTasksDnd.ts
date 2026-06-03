import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useCallback } from "react";

import type { TaskBlockDragData } from "../ui/TaskBlock";

type Params = {
  onMoveTask: (taskId: string, deltaY: number) => void;
  onResizeTask: (taskId: string, deltaY: number) => void;
};

/**
 * Today カレンダーの D&D を集約するフック。
 * 1 つの onDragEnd で move（時刻移動）と resize（長さ変更）を振り分け、
 * ドラッグ量（delta.y）を Container の楽観更新ハンドラへ渡す。
 */
export const useTasksDnd = ({ onMoveTask, onResizeTask }: Params) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent): void => {
      const data = event.active.data.current as TaskBlockDragData | undefined;
      if (!data) return;

      if (data.kind === "move") {
        onMoveTask(data.taskId, event.delta.y);
        return;
      }
      if (data.kind === "resize") {
        onResizeTask(data.taskId, event.delta.y);
      }
    },
    [onMoveTask, onResizeTask],
  );

  return { sensors, handleDragEnd };
};

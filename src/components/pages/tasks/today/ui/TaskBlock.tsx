import { useDraggable } from "@dnd-kit/core";

import { cn } from "@shared/lib/utils";

import {
  formatHourMinute,
  getHeightPxFromRange,
  getTopPxFromStartTime,
} from "../../shared/lib/time-grid";

import type { CSSProperties, MouseEvent } from "react";
import type { CalendarTask } from "../../shared/types";

type Props = {
  task: CalendarTask;
  col?: number;
  cols?: number;
  onClick?: (task: CalendarTask) => void;
};

const HORIZONTAL_GAP_PX = 2;
const PADDING_BOTTOM_PX = 1;
const MIN_RESIZE_HEIGHT_PX = 12;

export type TaskBlockDragData = {
  kind: "move" | "resize";
  task: CalendarTask;
};

const buildGoalStyle = (color: string | null): CSSProperties => {
  if (!color) return {};
  return {
    backgroundColor: color,
    color: "#ffffff",
    borderColor: color,
  };
};

const formatPomoBadge = (done: number, estimated: number | null): string | null => {
  if (done === 0) return null;
  if (estimated !== null && estimated > 0) return `${done}/${estimated}`;
  return `${done}`;
};

export const TaskBlock = ({ task, col = 0, cols = 1, onClick }: Props) => {
  const moveData: TaskBlockDragData = { kind: "move", task };
  const resizeData: TaskBlockDragData = { kind: "resize", task };

  const {
    setNodeRef: setMoveRef,
    attributes: moveAttributes,
    listeners: moveListeners,
    transform: moveTransform,
    isDragging: isMoving,
  } = useDraggable({ id: `task-move-${task.id}`, data: moveData });

  const {
    setNodeRef: setResizeRef,
    listeners: resizeListeners,
    transform: resizeTransform,
    isDragging: isResizing,
  } = useDraggable({ id: `task-resize-${task.id}`, data: resizeData });

  if (!task.scheduledStartTime) return null;

  const top = getTopPxFromStartTime(task.scheduledStartTime);
  const baseHeight =
    getHeightPxFromRange(task.scheduledStartTime, task.scheduledEndTime) - PADDING_BOTTOM_PX;
  const liveHeight = isResizing ? baseHeight + (resizeTransform?.y ?? 0) : baseHeight;
  const height = Math.max(liveHeight, MIN_RESIZE_HEIGHT_PX);

  const widthPercent = 100 / cols;
  const leftPercent = (col / cols) * 100;

  const isNoGoal = task.goal === null;
  const isHighPriority = task.priority === "high";
  const isDone = task.status === "done";

  const startLabel = formatHourMinute(task.scheduledStartTime);
  const endLabel = task.scheduledEndTime ? formatHourMinute(task.scheduledEndTime) : null;
  const timeRange = endLabel ? `${startLabel} – ${endLabel}` : startLabel;
  const pomoBadge = formatPomoBadge(task.pomodoroCount, task.estimatedPomodoros);

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    if (isMoving || isResizing) return;
    onClick?.(task);
  };

  const dragOverlayStyle: CSSProperties = isMoving
    ? {
        transform: `translate3d(${moveTransform?.x ?? 0}px, ${moveTransform?.y ?? 0}px, 0)`,
        zIndex: 30,
      }
    : {};

  return (
    <button
      ref={setMoveRef}
      type="button"
      onClick={handleClick}
      {...moveAttributes}
      {...moveListeners}
      className={cn(
        "absolute cursor-grab overflow-hidden rounded-sm border border-transparent px-2 py-0.5 text-left leading-tight shadow-sm transition-shadow hover:z-10 hover:shadow-md active:cursor-grabbing",
        "min-h-12 md:min-h-0",
        isNoGoal && "border-border bg-card text-foreground",
        isDone && "opacity-50",
        (isMoving || isResizing) && "shadow-lg",
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        left: `calc(${leftPercent}% + ${HORIZONTAL_GAP_PX}px)`,
        width: `calc(${widthPercent}% - ${HORIZONTAL_GAP_PX * 2}px)`,
        ...(isNoGoal ? {} : buildGoalStyle(task.goal?.color ?? null)),
        ...dragOverlayStyle,
      }}
    >
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
          {isHighPriority && (
            <span className="flex-shrink-0 rounded bg-red-600 px-1 py-px text-[9px] font-extrabold text-white">
              高
            </span>
          )}
          <span className={cn("min-w-0 truncate text-[12px] font-bold", isDone && "line-through")}>
            {task.title}
          </span>
          <span className="flex-shrink-0 text-[10px] font-medium tabular-nums opacity-85">
            {timeRange}
          </span>
        </div>

        {pomoBadge && (
          <span className="bg-primary inline-flex flex-shrink-0 items-center gap-0.5 rounded px-1 py-px text-[10px] font-bold text-white tabular-nums">
            🍅<span>{pomoBadge}</span>
          </span>
        )}
      </div>

      <span
        ref={setResizeRef}
        {...resizeListeners}
        className="absolute inset-x-0 bottom-0 z-10 h-2.5 cursor-ns-resize sm:h-1.5"
        aria-label="長さを変更"
        role="separator"
        onClick={(event) => event.stopPropagation()}
      />
    </button>
  );
};

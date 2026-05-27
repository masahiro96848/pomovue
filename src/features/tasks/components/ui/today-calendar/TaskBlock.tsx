"use client";

import { cn } from "@shared/lib/utils";

import {
  formatHourMinute,
  getHeightPxFromRange,
  getTopPxFromStartTime,
} from "../../../lib/time-grid";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  task: KanbanTask;
  col?: number;
  cols?: number;
  onClick?: (task: KanbanTask) => void;
};

const HORIZONTAL_GAP_PX = 2;
const PADDING_BOTTOM_PX = 1;

const buildGoalStyle = (color: string | null): React.CSSProperties => {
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
  if (!task.scheduledStartTime) return null;

  const top = getTopPxFromStartTime(task.scheduledStartTime);
  const height =
    getHeightPxFromRange(task.scheduledStartTime, task.scheduledEndTime) - PADDING_BOTTOM_PX;

  const widthPercent = 100 / cols;
  const leftPercent = (col / cols) * 100;

  const isNoGoal = task.goal === null;
  const isHighPriority = task.priority === "high";

  const startLabel = formatHourMinute(task.scheduledStartTime);
  const endLabel = task.scheduledEndTime ? formatHourMinute(task.scheduledEndTime) : null;
  const timeRange = endLabel ? `${startLabel} – ${endLabel}` : startLabel;
  const pomoBadge = formatPomoBadge(task.pomodoroCount, task.estimatedPomodoros);
  const isDone = task.status === "done";

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onClick?.(task);
  };

  const handleDragStart = (event: React.DragEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <button
      type="button"
      draggable
      onClick={handleClick}
      onDragStart={handleDragStart}
      className={cn(
        "absolute cursor-grab overflow-hidden rounded-sm border border-transparent px-2 py-0.5 text-left leading-tight shadow-sm transition-all hover:z-10 hover:-translate-y-px hover:shadow-md active:cursor-grabbing",
        isNoGoal && "border-border bg-card text-foreground",
        isDone && "opacity-50",
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        left: `calc(${leftPercent}% + ${HORIZONTAL_GAP_PX}px)`,
        width: `calc(${widthPercent}% - ${HORIZONTAL_GAP_PX * 2}px)`,
        ...(isNoGoal ? {} : buildGoalStyle(task.goal?.color ?? null)),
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
    </button>
  );
};

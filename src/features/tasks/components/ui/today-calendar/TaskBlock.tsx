"use client";

import { cn } from "@shared/lib/utils";

import { TIME_GRID } from "../../../constants/time-grid";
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

const HORIZONTAL_GAP_PX = 4;

const PADDING_BOTTOM_PX = 4;
const COMPACT_HEIGHT_THRESHOLD_PX = TIME_GRID.SLOT_HEIGHT_PX * 2;

const buildGoalStyle = (color: string | null): React.CSSProperties => {
  if (!color) return {};
  return {
    backgroundColor: `${color}1F`,
    color,
    borderColor: `${color}55`,
  };
};

const formatPomoLabel = (done: number, estimated: number | null): string => {
  if (estimated !== null && estimated > 0) return `${done} / ${estimated} pomo`;
  if (done > 0) return `${done} pomo`;
  return "";
};

export const TaskBlock = ({ task, col = 0, cols = 1, onClick }: Props) => {
  if (!task.scheduledStartTime) return null;

  const top = getTopPxFromStartTime(task.scheduledStartTime);
  const height =
    getHeightPxFromRange(task.scheduledStartTime, task.scheduledEndTime) - PADDING_BOTTOM_PX;
  const isCompact = height < COMPACT_HEIGHT_THRESHOLD_PX;

  const widthPercent = 100 / cols;
  const leftPercent = (col / cols) * 100;

  const isNoGoal = task.goal === null;
  const isHighPriority = task.priority === "high";

  const startLabel = formatHourMinute(task.scheduledStartTime);
  const endLabel = task.scheduledEndTime ? formatHourMinute(task.scheduledEndTime) : null;
  const timeRange = endLabel ? `${startLabel} – ${endLabel}` : startLabel;
  const pomoLabel = formatPomoLabel(task.pomodoroCount, task.estimatedPomodoros);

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
        "absolute cursor-grab overflow-hidden border border-transparent px-2.5 py-1.5 text-left text-xs shadow-sm transition-all hover:z-10 hover:-translate-y-px hover:shadow-md active:cursor-grabbing",
        isNoGoal && "border-border bg-card text-foreground",
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        left: `calc(${leftPercent}% + ${HORIZONTAL_GAP_PX}px)`,
        width: `calc(${widthPercent}% - ${HORIZONTAL_GAP_PX * 2}px)`,
        ...(isNoGoal ? {} : buildGoalStyle(task.goal?.color ?? null)),
      }}
    >
      <div className="flex items-start gap-1.5">
        <span className="min-w-0 flex-1 truncate leading-tight font-bold">{task.title}</span>
        {isHighPriority && (
          <span className="bg-primary mt-0.5 flex-shrink-0 rounded px-1 py-px text-[9px] font-extrabold text-white">
            高
          </span>
        )}
      </div>

      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium tabular-nums opacity-80">
        <span>{timeRange}</span>
        {pomoLabel && (
          <>
            <span aria-hidden>·</span>
            <span>{pomoLabel}</span>
          </>
        )}
      </div>

      {!isCompact && task.goal !== null && (
        <div className="mt-0.5 truncate text-[10px] font-medium opacity-70">{task.goal.name}</div>
      )}
    </button>
  );
};

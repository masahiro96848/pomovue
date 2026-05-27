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
  onClick?: (task: KanbanTask) => void;
};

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

export const TaskBlock = ({ task, onClick }: Props) => {
  if (!task.scheduledStartTime) return null;

  const top = getTopPxFromStartTime(task.scheduledStartTime);
  const height =
    getHeightPxFromRange(task.scheduledStartTime, task.scheduledEndTime) - PADDING_BOTTOM_PX;
  const isCompact = height < COMPACT_HEIGHT_THRESHOLD_PX;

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

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "absolute inset-x-0 cursor-pointer overflow-hidden border border-transparent px-2.5 py-1.5 text-left text-xs shadow-sm transition-all hover:z-10 hover:-translate-y-px hover:shadow-md",
        isNoGoal && "border-border bg-card text-foreground",
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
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

      {!isCompact && (
        <>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] font-medium tabular-nums opacity-80">
            <span>{timeRange}</span>
            {pomoLabel && (
              <>
                <span aria-hidden>·</span>
                <span>{pomoLabel}</span>
              </>
            )}
          </div>
          {task.goal !== null && (
            <div className="mt-0.5 truncate text-[10px] font-medium opacity-70">
              {task.goal.name}
            </div>
          )}
        </>
      )}
      {isCompact && pomoLabel && (
        <span className="ml-1 text-[10px] font-medium tabular-nums opacity-70">{pomoLabel}</span>
      )}
    </button>
  );
};

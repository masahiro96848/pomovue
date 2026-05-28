"use client";

import { PiCalendarBlankDuotone } from "react-icons/pi";

import { PriorityBadge } from "@shared/components/ui/PriorityBadge";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY } from "../../../../constants";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  task: KanbanTask;
  goalColor: string | null;
  onTaskClick?: ((task: KanbanTask) => void) | undefined;
};

const toLocalDateStr = (d: Date): string => {
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const formatHourMinute = (d: Date): string => {
  const hh = d.getHours().toString().padStart(2, "0");
  const mm = d.getMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
};

const buildScheduleLabel = (task: KanbanTask): string | null => {
  const todayStr = toLocalDateStr(new Date());

  if (task.scheduledStartTime) {
    const start = new Date(task.scheduledStartTime);
    const startDateStr = toLocalDateStr(start);
    const dateLabel =
      startDateStr === todayStr ? "今日" : `${start.getMonth() + 1}/${start.getDate()}`;
    let timeLabel = formatHourMinute(start);
    if (task.scheduledEndTime) {
      const end = new Date(task.scheduledEndTime);
      timeLabel += `–${formatHourMinute(end)}`;
    }
    return `${dateLabel} ${timeLabel}`;
  }

  if (task.scheduledDate) {
    const dateStr = task.scheduledDate.slice(0, 10);
    if (dateStr === todayStr) return "今日";
    const d = new Date(`${dateStr}T00:00:00`);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  return null;
};

const isOverdueDate = (task: KanbanTask): boolean => {
  const todayStr = toLocalDateStr(new Date());
  if (task.scheduledStartTime) {
    return toLocalDateStr(new Date(task.scheduledStartTime)) < todayStr;
  }
  if (task.scheduledDate) {
    return task.scheduledDate.slice(0, 10) < todayStr;
  }
  return false;
};

export const TaskListRow = ({ task, goalColor: _goalColor, onTaskClick }: Props) => {
  const isDone = task.status === "done";
  const scheduleLabel = buildScheduleLabel(task);
  const overdue = scheduleLabel !== null && !isDone && isOverdueDate(task);

  return (
    <div
      className={cn(
        "border-border bg-card hover:border-foreground/20 overflow-hidden rounded-xl border shadow-sm transition-all",
        isDone && "opacity-60",
        onTaskClick && "cursor-pointer",
      )}
      onClick={() => onTaskClick?.(task)}
      role={onTaskClick ? "button" : undefined}
      tabIndex={onTaskClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onTaskClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onTaskClick(task);
        }
      }}
    >
      <div className="flex flex-1 items-start gap-3 px-3 py-3 sm:px-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span
            className={cn(
              "text-sm leading-snug font-semibold",
              isDone && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {task.priority === TASK_PRIORITY.HIGH && <PriorityBadge variant="icon" />}
            {scheduleLabel && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums",
                  overdue ? "text-destructive" : "text-muted-foreground",
                )}
              >
                <PiCalendarBlankDuotone className="size-4" />
                {scheduleLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

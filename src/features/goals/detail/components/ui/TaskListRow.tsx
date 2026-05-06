"use client";

import { PiCalendarDotsDuotone, PiPencilSimpleDuotone, PiTrashDuotone } from "react-icons/pi";

import { formatDate } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY } from "../../../constants";

import type { Task } from "../../types/task";

type Props = {
  task: Task;
  goalColor: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onTaskClick?: ((task: Task) => void) | undefined;
};

export function TaskListRow({ task, goalColor: _goalColor, onEdit, onDelete, onTaskClick }: Props) {
  const isDone = task.status === "done";
  const deadline = task.deadline ? formatDate(task.deadline) : null;

  return (
    <div
      className={cn(
        "group border-border bg-card overflow-hidden rounded-xl border shadow-sm transition-all",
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
      <div className="flex">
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
            <div className="flex flex-wrap items-center gap-1.5">
              {task.priority === TASK_PRIORITY.HIGH && (
                <span className="rounded-full border border-amber-400 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-600">
                  重要
                </span>
              )}
              {deadline && !isDone && (
                <span className="text-muted-foreground flex items-center gap-1 text-xs">
                  <PiCalendarDotsDuotone className="size-3" />
                  {deadline}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <div className="flex items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(task);
                }}
                className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors"
                aria-label="編集"
              >
                <PiPencilSimpleDuotone className="size-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task);
                }}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive flex size-7 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors"
                aria-label="削除"
              >
                <PiTrashDuotone className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

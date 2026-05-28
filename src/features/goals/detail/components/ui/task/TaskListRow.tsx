"use client";

import { PriorityBadge } from "@shared/components/ui/PriorityBadge";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY } from "../../../../constants";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  task: KanbanTask;
  goalColor: string | null;
  onTaskClick?: ((task: KanbanTask) => void) | undefined;
};

export const TaskListRow = ({ task, goalColor: _goalColor, onTaskClick }: Props) => {
  const isDone = task.status === "done";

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
          {task.priority === TASK_PRIORITY.HIGH && (
            <div className="flex flex-wrap items-center gap-1.5">
              <PriorityBadge variant="icon" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

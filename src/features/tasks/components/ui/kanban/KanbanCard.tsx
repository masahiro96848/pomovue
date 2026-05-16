"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { PriorityBadge } from "@shared/components/ui/PriorityBadge";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY, TASK_STATUS } from "../../../constants";

import type { KanbanTask } from "../../../types/kanban";

type Props = {
  task: KanbanTask;
  compact?: boolean;
  sortable?: boolean;
  onEdit: (task: KanbanTask) => void;
};

export const KanbanCard = ({ task, compact, sortable = true, onEdit }: Props) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !sortable,
  });

  const style = sortable ? { transform: CSS.Transform.toString(transform), transition } : undefined;

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border-border/40 bg-muted/30 rounded-lg border-2 border-dashed p-3"
      >
        <p className="text-sm font-medium opacity-0">{task.title}</p>
      </div>
    );
  }

  const isDone = task.status === TASK_STATUS.DONE;
  const goalColor = task.goal?.color ?? null;

  const isHighPriority = !isDone && task.priority === TASK_PRIORITY.HIGH;
  const hasPomodoroInfo = task.pomodoroCount > 0 || !!task.estimatedPomodoros;
  const showBottom = !compact && !isDone;

  return (
    <div
      ref={sortable ? setNodeRef : undefined}
      style={style}
      {...(sortable ? attributes : {})}
      {...(sortable ? listeners : {})}
      onClick={() => onEdit(task)}
      className={cn(
        "group rounded-lg border transition-all",
        sortable ? "cursor-grab active:cursor-grabbing" : "active:bg-muted/50 cursor-pointer",
        compact ? "px-2.5 py-2" : "px-3 py-2.5",
        isDone
          ? "border-border/40 bg-muted/40 opacity-60"
          : "border-border/60 bg-card hover:border-border hover:shadow-sm",
      )}
    >
      {/* Title row */}
      <p
        className={cn(
          "min-w-0 leading-snug",
          "line-clamp-2",
          compact ? "text-xs" : "text-sm font-medium",
          isDone ? "text-muted-foreground line-through" : "text-foreground",
        )}
      >
        {task.title}
      </p>

      {/* Meta row: goal name + priority + pomodoro */}
      {showBottom && (
        <div className="mt-1.5 flex items-center gap-2">
          {task.goal && (
            <span
              className="max-w-[120px] truncate rounded px-1.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: `${goalColor ?? "#94a3b8"}18`,
                color: goalColor ?? "#94a3b8",
              }}
            >
              {task.goal.name}
            </span>
          )}
          {isHighPriority && <PriorityBadge variant="icon" />}
          {hasPomodoroInfo && (
            <span className="text-muted-foreground/80 ml-auto text-sm tabular-nums">
              🍅{" "}
              {task.estimatedPomodoros
                ? `${task.pomodoroCount}/${task.estimatedPomodoros}`
                : task.pomodoroCount}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

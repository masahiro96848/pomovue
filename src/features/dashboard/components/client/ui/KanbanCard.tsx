"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { cn } from "@shared/lib/utils";

import { PomodoroStartButton } from "@features/pomodoroTimer/components/client/PomodoroStartButton";

import { TASK_STATUS } from "../../../constants";

import type { DashboardTask } from "../../../types/dashboard";

type Props = {
  task: DashboardTask;
  compact?: boolean;
  sortable?: boolean;
  onEdit: (task: DashboardTask) => void;
  onToggleStatus: (taskId: string) => void;
};

const PRIORITY_DOT: Record<string, string> = {
  high: "bg-red-500",
  medium: "bg-amber-400",
  low: "bg-slate-300",
};

const PRIORITY_LABEL: Record<string, string> = {
  high: "高",
  medium: "中",
  low: "低",
};

export function KanbanCard({ task, compact, sortable = true, onEdit, onToggleStatus }: Props) {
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
      {/* Top row: goal + priority */}
      {!compact && (task.goal || task.priority) && (
        <div className="mb-1.5 flex items-center gap-1.5">
          {task.goal && (
            <span className="flex items-center gap-1 truncate text-[11px] text-slate-500">
              <span
                className="inline-block size-2 shrink-0 rounded-sm"
                style={{ backgroundColor: goalColor ?? "#94a3b8" }}
              />
              <span className="truncate">{task.goal.name}</span>
            </span>
          )}
          {task.priority && (
            <span className="ml-auto flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
              <span className={cn("size-1.5 rounded-full", PRIORITY_DOT[task.priority])} />
              {PRIORITY_LABEL[task.priority]}
            </span>
          )}
        </div>
      )}

      {/* Title row with checkbox */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className="-ml-2 flex shrink-0 items-center justify-center p-2.5"
          aria-label={isDone ? "未完了に戻す" : "完了にする"}
        >
          <span
            className={cn(
              "flex size-4 items-center justify-center rounded border transition-colors",
              isDone
                ? "border-emerald-500 bg-emerald-500 text-white"
                : "border-slate-300 hover:border-slate-400",
            )}
          >
            {isDone && (
              <svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 5.5L4 7.5L8 3" />
              </svg>
            )}
          </span>
        </button>
        <p
          className={cn(
            "min-w-0 flex-1 truncate leading-snug",
            compact ? "text-xs" : "text-[13px]",
            isDone ? "text-muted-foreground line-through" : "text-foreground",
          )}
        >
          {task.title}
        </p>
      </div>

      {/* Bottom row: pomodoro count + start button */}
      {!compact && !isDone && (task.pomodoroCount > 0 || task.estimatedPomodoros) && (
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-[11px] text-slate-400 tabular-nums">
            🍅{" "}
            {task.estimatedPomodoros
              ? `${task.pomodoroCount}/${task.estimatedPomodoros}`
              : task.pomodoroCount}
          </span>
          <span className="opacity-0 transition-opacity group-hover:opacity-100">
            <PomodoroStartButton
              task={{
                id: task.id,
                title: task.title,
                goalId: task.goalId,
                goalColor: task.goal?.color ?? null,
              }}
            />
          </span>
        </div>
      )}
      {!compact && !isDone && !(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
        <div className="mt-1 flex justify-end">
          <span className="opacity-0 transition-opacity group-hover:opacity-100">
            <PomodoroStartButton
              task={{
                id: task.id,
                title: task.title,
                goalId: task.goalId,
                goalColor: task.goal?.color ?? null,
              }}
            />
          </span>
        </div>
      )}
    </div>
  );
}

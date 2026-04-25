"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";

import { PomodoroStartButton } from "@features/timer/components/PomodoroStartButton";

import { cn } from "@lib/utils";

import { DEFAULT_GOAL_COLOR, TASK_STATUS } from "../constants";

import type { DashboardTask } from "../types";

type Props = {
  task: DashboardTask;
  compact?: boolean;
  onEdit: (task: DashboardTask) => void;
  onToggleStatus: (taskId: string) => void;
};

export function KanbanCard({ task, compact, onEdit, onToggleStatus }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const goalColor = task.goal?.color ?? DEFAULT_GOAL_COLOR;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border-primary/30 bg-primary/5 rounded-xl border-2 border-dashed p-3"
      >
        <p className="text-sm font-medium opacity-0">{task.title}</p>
      </div>
    );
  }

  const isDone = task.status === TASK_STATUS.DONE;
  const hasGoal = !!task.goal;

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        borderLeftWidth: hasGoal ? "3px" : undefined,
        borderLeftColor: hasGoal ? goalColor : undefined,
        borderLeftStyle: !hasGoal ? "dashed" : undefined,
      }}
      {...attributes}
      {...listeners}
      onClick={() => onEdit(task)}
      className={cn(
        "cursor-grab rounded-xl border transition-all duration-200 active:cursor-grabbing",
        compact ? "px-2 py-1.5" : "p-3",
        !hasGoal && "border-l-border/50 border-l-2",
        isDone
          ? "from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/5 bg-gradient-to-r shadow-sm hover:shadow-md"
          : "bg-card shadow-sm hover:-translate-y-0.5 hover:shadow-md",
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className={cn(
            "flex flex-shrink-0 items-center justify-center rounded-full border-2 transition-all",
            compact ? "mt-0 size-4" : "mt-0.5 size-5",
            isDone
              ? "border-primary bg-primary shadow-primary/30 hover:bg-primary/90 text-white shadow-sm"
              : "border-muted-foreground/30 hover:border-primary hover:bg-primary/10 hover:shadow-sm",
          )}
          aria-label={isDone ? "未完了に戻す" : "完了にする"}
        >
          {isDone && (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ duration: 0.3 }}
              width={compact ? "8" : "10"}
              height={compact ? "8" : "10"}
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 5.5L4 7.5L8 3" />
            </motion.svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          {task.goal && !compact && (
            <div className="mb-1">
              <span
                className="inline-block max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                style={{ backgroundColor: goalColor }}
              >
                {task.goal.name}
              </span>
            </div>
          )}
          <p
            className={cn(
              "leading-snug font-semibold",
              compact ? "text-xs" : "text-sm",
              isDone ? "text-muted-foreground line-through" : "text-foreground",
            )}
          >
            {task.title}
          </p>
          {!compact && task.description && (
            <p className="text-muted-foreground/70 mt-1 truncate text-xs">{task.description}</p>
          )}
          {!compact && (
            <div className="mt-2 flex items-center gap-1.5">
              {task.priority && (
                <span
                  className={cn(
                    "inline-block rounded-md px-1.5 py-0.5 text-xs font-bold",
                    task.priority === "high"
                      ? "bg-destructive/15 text-destructive"
                      : task.priority === "medium"
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {task.priority === "high" ? "高" : task.priority === "medium" ? "中" : "低"}
                </span>
              )}
              <span className="flex-1" />
              {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
                <span className="bg-primary/10 text-primary flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums">
                  <span>&#x1F345;</span>
                  {task.estimatedPomodoros
                    ? `${task.pomodoroCount}/${task.estimatedPomodoros}`
                    : task.pomodoroCount}
                </span>
              )}
              {!isDone && (
                <PomodoroStartButton
                  task={{
                    id: task.id,
                    title: task.title,
                    goalId: task.goalId,
                    goalColor: task.goal?.color ?? null,
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

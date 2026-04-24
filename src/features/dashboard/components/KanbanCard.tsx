"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";

import { PomodoroStartButton } from "@features/timer/components/PomodoroStartButton";

import type { DashboardTask } from "../types";

type Props = {
  task: DashboardTask;
  onEdit: (task: DashboardTask) => void;
  onToggleStatus: (taskId: string) => void;
};

export function KanbanCard({ task, onEdit, onToggleStatus }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border-primary/30 bg-primary/5 rounded-lg border-2 border-dashed p-3"
      >
        <p className="text-sm font-medium opacity-0">{task.title}</p>
      </div>
    );
  }

  const isDone = task.status === "done";

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onEdit(task)}
      className={`cursor-grab rounded-lg border p-3 shadow-sm transition-colors active:cursor-grabbing ${
        isDone
          ? "bg-emerald-50/50 hover:bg-emerald-50/80 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/30"
          : "bg-card hover:bg-muted/50"
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className={`mt-0.5 flex size-4 flex-shrink-0 items-center justify-center rounded-full border transition-colors ${
            isDone
              ? "border-primary bg-primary text-primary-foreground hover:bg-primary/80"
              : "border-muted-foreground/40 hover:border-primary hover:bg-primary/10"
          }`}
          aria-label={isDone ? "未完了に戻す" : "完了にする"}
        >
          {isDone && (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ duration: 0.3 }}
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
            </motion.svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          {task.goal && (
            <div className="mb-1 flex items-center gap-1.5">
              <span
                className="inline-block size-2 flex-shrink-0 rounded-full"
                style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
              />
              <span className="text-muted-foreground truncate text-xs">{task.goal.name}</span>
            </div>
          )}
          <p
            className={`text-sm leading-snug font-medium ${isDone ? "text-muted-foreground line-through" : "text-foreground"}`}
          >
            {task.title}
          </p>
          {task.description && (
            <p className="text-muted-foreground/70 mt-1 truncate text-xs">{task.description}</p>
          )}
          <div className="mt-1.5 flex items-center gap-1.5">
            {task.priority && (
              <span
                className={`inline-block rounded px-1.5 py-0.5 text-xs font-medium ${
                  task.priority === "high"
                    ? "bg-destructive/10 text-destructive"
                    : task.priority === "medium"
                      ? "bg-amber-500/10 text-amber-600"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {task.priority === "high" ? "高" : task.priority === "medium" ? "中" : "低"}
              </span>
            )}
            <span className="flex-1" />
            {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
              <span className="text-muted-foreground flex items-center gap-0.5 text-xs">
                <span className="text-orange-500">&#x1F345;</span>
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
        </div>
      </div>
    </div>
  );
}

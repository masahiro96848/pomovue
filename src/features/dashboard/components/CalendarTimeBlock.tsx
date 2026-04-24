"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

import { PomodoroStartButton } from "@features/timer/components/PomodoroStartButton";

import type { CalendarBlockStyle } from "../hooks/useCalendarGrid";
import type { DashboardTask } from "../types";

type Props = {
  task: DashboardTask;
  style: CalendarBlockStyle;
  onClick: (task: DashboardTask) => void;
};

export function CalendarTimeBlock({ task, style, onClick }: Props) {
  const goalColor = task.goal?.color ?? "#94a3b8";
  const isDone = task.status === "done";
  const isCompact = style.height < 40;

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });

  const dragStyle = {
    transform: CSS.Translate.toString(transform),
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={{
          ...dragStyle,
          top: `${style.top}px`,
          height: `${style.height}px`,
        }}
        className="border-primary/30 absolute right-1 left-1 rounded-md border-2 border-dashed opacity-30"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        ...dragStyle,
        top: `${style.top}px`,
        height: `${style.height}px`,
        borderLeftWidth: "3px",
        borderLeftColor: goalColor,
      }}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task)}
      className={`absolute right-1 left-1 cursor-grab overflow-hidden rounded-md border px-2 py-1 text-left transition-colors active:cursor-grabbing ${
        isDone
          ? "border-border bg-emerald-50/40 opacity-60 dark:bg-emerald-950/20"
          : "bg-card hover:bg-muted/50 border-border shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {isDone && (
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="flex-shrink-0 text-emerald-500"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          )}
          <p
            className={`min-w-0 flex-1 truncate text-xs leading-tight font-medium ${
              isDone ? "text-muted-foreground line-through" : "text-foreground"
            }`}
          >
            {task.title}
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-0.5">
          {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
            <span className="text-muted-foreground text-xs">
              <span className="text-orange-500">&#x1F345;</span>
              {task.estimatedPomodoros
                ? `${task.pomodoroCount}/${task.estimatedPomodoros}`
                : task.pomodoroCount}
            </span>
          )}
          {!isDone && !isCompact && (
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
      {!isCompact && task.scheduledStartTime && (
        <p className="text-muted-foreground mt-0.5 text-[10px]">
          {formatTime(task.scheduledStartTime)}
          {task.scheduledEndTime && ` - ${formatTime(task.scheduledEndTime)}`}
        </p>
      )}
    </div>
  );
}

function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  const h = String(d.getUTCHours()).padStart(2, "0");
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

"use client";

import { useEffect, useRef } from "react";
import {
  PiCalendarBlankBold,
  PiClockBold,
  PiFlagBold,
  PiNotePencilBold,
  PiPlayCircleFill,
  PiStopCircleBold,
  PiTargetBold,
  PiTextAlignLeftBold,
} from "react-icons/pi";

import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { cn } from "@lib/utils";

import { TASK_STATUS } from "../constants";

import type { DashboardTask } from "../types";

type Props = {
  task: DashboardTask;
  anchorRect: DOMRect;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: (taskId: string) => void;
};

const PRIORITY_CONFIG: Record<string, { label: string; className: string }> = {
  high: { label: "高い", className: "text-destructive" },
  medium: { label: "普通", className: "text-primary" },
  low: { label: "低い", className: "text-muted-foreground" },
};

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()]}）`;
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5 py-1">
      <span className="text-muted-foreground flex w-20 items-center gap-1.5 text-xs">
        {icon}
        {label}
      </span>
      <span className="text-foreground min-w-0 flex-1 text-xs">{children}</span>
    </div>
  );
}

export function TaskDetailPopover({ task, anchorRect, onClose, onEdit, onToggleStatus }: Props) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const isDone = task.status === TASK_STATUS.DONE;
  const { state, isPaused, startPomodoro, stopPomodoro } = usePomodoro();
  const isRunning =
    state.status === "working" || state.status === "short_break" || state.status === "long_break";
  const isActiveForThis = isRunning && state.taskId === task.id;
  const isOtherTaskRunning = isRunning && state.taskId !== task.id;

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    // Mobile: bottom sheet, no position calculation needed
    if (window.innerWidth < 640) {
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
      return;
    }

    const rect = el.getBoundingClientRect();
    const gap = 12;

    let left = anchorRect.right + gap;
    let top = anchorRect.top;

    if (left + rect.width > window.innerWidth - 16) {
      left = anchorRect.left - rect.width - gap;
    }
    if (left < 16) {
      left = Math.max(16, (window.innerWidth - rect.width) / 2);
    }
    if (top + rect.height > window.innerHeight - 16) {
      top = window.innerHeight - rect.height - 16;
    }
    if (top < 16) {
      top = 16;
    }

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.opacity = "1";
    el.style.transform = "translateX(0)";
  }, [anchorRect]);

  const scheduledDate = formatDate(task.scheduledDate);
  const deadline = formatDate(task.deadline);
  const priority = task.priority ? PRIORITY_CONFIG[task.priority] : null;

  const handleStartPomodoro = () => {
    if (isActiveForThis) return;
    startPomodoro({
      id: task.id,
      title: task.title,
      goalId: task.goalId,
      goalColor: task.goal?.color ?? null,
    });
    onClose();
  };

  return (
    <>
      {/* Transparent overlay */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Popover */}
      <div
        ref={popoverRef}
        className="border-border bg-card fixed inset-x-0 bottom-0 z-50 w-full rounded-t-xl rounded-b-none border pb-[env(safe-area-inset-bottom)] shadow-2xl transition-[opacity,transform] duration-200 sm:inset-auto sm:bottom-auto sm:w-96 sm:rounded-xl sm:pb-0"
        style={{
          opacity: 0,
          transform: window.innerWidth < 640 ? "translateY(16px)" : "translateX(-8px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: title + goal */}
        <div className="px-5 pt-4 pb-3">
          <h3
            className={cn(
              "text-[15px] leading-snug font-bold",
              isDone && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </h3>
          {task.goal && (
            <div className="mt-2 flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
              />
              <span className="text-muted-foreground text-xs font-medium">{task.goal.name}</span>
            </div>
          )}
        </div>

        {/* Description */}
        {task.description && (
          <div className="border-border/50 mx-5 border-t px-0 pt-3 pb-2">
            <div className="flex items-start gap-1.5">
              <PiTextAlignLeftBold className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
              <p className="text-muted-foreground text-xs leading-relaxed">{task.description}</p>
            </div>
          </div>
        )}

        {/* Properties */}
        <div className="border-border/50 mx-5 border-t py-2.5">
          {priority && (
            <InfoRow icon={<PiFlagBold className="size-3.5" />} label="優先度">
              <span className={cn("font-medium", priority.className)}>{priority.label}</span>
            </InfoRow>
          )}

          {task.goal && (
            <InfoRow icon={<PiTargetBold className="size-3.5" />} label="ゴール">
              <span className="font-medium">{task.goal.name}</span>
            </InfoRow>
          )}

          {scheduledDate && (
            <InfoRow icon={<PiCalendarBlankBold className="size-3.5" />} label="予定日">
              {scheduledDate}
            </InfoRow>
          )}

          {deadline && (
            <InfoRow icon={<PiClockBold className="size-3.5" />} label="締切">
              <span className="text-destructive font-medium">{deadline}</span>
            </InfoRow>
          )}

          {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
            <InfoRow icon={<span className="text-sm">🍅</span>} label="ポモドーロ">
              <span className="font-bold tabular-nums">{task.pomodoroCount}</span>
              {task.estimatedPomodoros && (
                <span className="text-muted-foreground"> / {task.estimatedPomodoros}</span>
              )}
            </InfoRow>
          )}
        </div>

        {/* Actions */}
        <div className="border-border/50 flex items-center gap-2 border-t px-5 py-3">
          {!isDone &&
            (isActiveForThis ? (
              <button
                type="button"
                onClick={() => stopPomodoro()}
                className="bg-destructive/10 text-destructive hover:bg-destructive/20 flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors"
              >
                <PiStopCircleBold className="size-4" />
                {isPaused ? "中止する" : "中止する"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartPomodoro}
                disabled={isOtherTaskRunning}
                className={cn(
                  "flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold shadow-sm transition-colors",
                  isOtherTaskRunning
                    ? "bg-muted text-muted-foreground cursor-not-allowed shadow-none"
                    : "bg-primary hover:bg-primary/90 text-white",
                )}
              >
                <PiPlayCircleFill className="size-4" />
                {isOtherTaskRunning ? "他タスク実行中" : "ポモドーロ開始"}
              </button>
            ))}

          <button
            type="button"
            onClick={() => onToggleStatus(task.id)}
            className={cn(
              "min-h-[44px] rounded-lg px-3 py-2 text-xs font-medium transition-colors",
              isDone
                ? "bg-muted text-muted-foreground hover:bg-muted/80"
                : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 border",
            )}
          >
            {isDone ? "未完了に戻す" : "完了にする"}
          </button>

          <span className="flex-1" />

          <button
            type="button"
            onClick={onEdit}
            className="text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1 rounded-lg p-2 transition-colors"
            title="編集"
          >
            <PiNotePencilBold className="size-4" />
          </button>
        </div>
      </div>
    </>
  );
}

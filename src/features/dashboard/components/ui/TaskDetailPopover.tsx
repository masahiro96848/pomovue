"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiMinusBold,
  PiNotePencilBold,
  PiPlayCircleFill,
  PiStopCircleBold,
  PiTargetBold,
  PiTimerBold,
  PiTrashBold,
  PiXBold,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { usePomodoro } from "@features/pomodoroTimer/hooks/usePomodoro";

import { TASK_STATUS } from "../../constants";

import type { DashboardTask } from "../../types/dashboard";

type Props = {
  task: DashboardTask | null;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

const PRIORITY_CONFIG: Record<string, { label: string; dot: string; bg: string }> = {
  high: { label: "高", dot: "bg-red-500", bg: "bg-red-50 text-red-700" },
  medium: { label: "中", dot: "bg-amber-400", bg: "bg-amber-50 text-amber-700" },
  low: { label: "低", dot: "bg-slate-300", bg: "bg-slate-100 text-slate-600" },
};

const STATUS_CONFIG: Record<string, { label: string; bg: string }> = {
  todo: { label: "未完了", bg: "bg-blue-50 text-blue-700" },
  in_progress: { label: "進行中", bg: "bg-sky-50 text-sky-700" },
  done: { label: "完了", bg: "bg-emerald-50 text-emerald-700" },
};

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()]}）`;
}

function formatTime(timeStr: string | null): string | null {
  if (!timeStr) return null;
  return timeStr.slice(0, 5);
}

/* ── Detail content (shared) ── */

function DetailContent({ task }: { task: DashboardTask }) {
  const isDone = task.status === TASK_STATUS.DONE;
  const priority = task.priority ? PRIORITY_CONFIG[task.priority] : null;
  const status = STATUS_CONFIG[task.status] ?? STATUS_CONFIG["todo"]!;
  const scheduledDate = formatDate(task.scheduledDate);
  const deadline = formatDate(task.deadline);
  const completedDate = formatDate(task.completedAt);
  const startTime = formatTime(task.scheduledStartTime);
  const endTime = formatTime(task.scheduledEndTime);
  const hasTimeRange = startTime || endTime;

  return (
    <div className="flex flex-col gap-5">
      <p
        className={cn(
          "text-lg leading-snug font-bold sm:text-xl",
          isDone && "text-muted-foreground line-through",
        )}
      >
        {task.title}
      </p>

      <div className="flex flex-wrap gap-2">
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", status.bg)}>
          {status.label}
        </span>
        {priority && (
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", priority.bg)}>
            <span
              className={cn("mr-1 inline-block size-1.5 rounded-full align-middle", priority.dot)}
            />
            優先度: {priority.label}
          </span>
        )}
      </div>

      <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
        {task.goal && (
          <div className="flex items-center gap-3">
            <PiTargetBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">ゴール</p>
              <div className="flex items-center gap-1.5">
                <span
                  className="size-2.5 shrink-0 rounded"
                  style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
                />
                <p className="text-sm font-medium">{task.goal.name}</p>
              </div>
            </div>
          </div>
        )}

        {scheduledDate && (
          <div className="flex items-center gap-3">
            <PiCalendarBlankBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">予定日</p>
              <p className="text-sm font-medium">{scheduledDate}</p>
            </div>
          </div>
        )}

        {hasTimeRange && (
          <div className="flex items-center gap-3">
            <PiClockBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">時間</p>
              <p className="text-sm font-medium tabular-nums">
                {startTime ?? "--:--"} - {endTime ?? "--:--"}
              </p>
            </div>
          </div>
        )}

        {deadline && (
          <div className="flex items-center gap-3">
            <PiClockBold className="text-destructive size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">締切</p>
              <p className="text-destructive text-sm font-semibold">{deadline}</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <PiTimerBold className="text-muted-foreground size-4 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">ポモドーロ</p>
            <p className="text-sm font-medium tabular-nums">
              {task.pomodoroCount}
              {task.estimatedPomodoros ? ` / ${task.estimatedPomodoros}` : ""} 回
            </p>
          </div>
        </div>

        {isDone && completedDate && (
          <div className="flex items-center gap-3">
            <PiCheckCircleBold className="size-4 shrink-0 text-emerald-500" />
            <div>
              <p className="text-muted-foreground text-xs">完了日</p>
              <p className="text-sm font-medium">{completedDate}</p>
            </div>
          </div>
        )}

        {!task.goal && !scheduledDate && !deadline && !hasTimeRange && task.pomodoroCount === 0 && (
          <p className="text-muted-foreground/50 text-sm">詳細情報なし</p>
        )}
      </div>

      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">説明</p>
        {task.description ? (
          <p className="border-border bg-muted/20 rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
            {task.description}
          </p>
        ) : (
          <p className="border-border text-muted-foreground/50 rounded-xl border border-dashed px-4 py-3 text-sm">
            説明なし
          </p>
        )}
      </div>
    </div>
  );
}

/* ── Footer actions ── */

function DetailFooter({
  task,
  onClose,
  onToggleStatus,
  onDelete,
}: {
  task: DashboardTask;
  onClose: () => void;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
}) {
  const isDone = task.status === TASK_STATUS.DONE;
  const { state, isPaused, startPomodoro, stopPomodoro } = usePomodoro();
  const isRunning =
    state.status === "working" || state.status === "short_break" || state.status === "long_break";
  const isActiveForThis = isRunning && state.taskId === task.id;
  const isOtherTaskRunning = isRunning && state.taskId !== task.id;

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
    <div className="border-border flex flex-col gap-2 border-t px-5 py-4 sm:px-6">
      {!isDone &&
        (isActiveForThis ? (
          <button
            type="button"
            onClick={() => stopPomodoro()}
            className="bg-destructive/10 text-destructive hover:bg-destructive/20 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors"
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
              "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
              isOtherTaskRunning
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : "bg-primary hover:bg-primary/90 text-white",
            )}
          >
            <PiPlayCircleFill className="size-4" />
            {isOtherTaskRunning ? "他タスク実行中" : "ポモドーロ開始"}
          </button>
        ))}

      <button
        type="button"
        onClick={() => {
          onToggleStatus(task.id);
          onClose();
        }}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
          isDone
            ? "bg-muted text-muted-foreground hover:bg-muted/80"
            : "bg-emerald-500 text-white hover:bg-emerald-600",
        )}
      >
        <PiCheckCircleBold className="size-4" />
        {isDone ? "未完了に戻す" : "完了にする"}
      </button>

      <button
        type="button"
        onClick={() => {
          onDelete(task.id);
          onClose();
        }}
        className="text-muted-foreground hover:text-destructive flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs transition-colors"
      >
        <PiTrashBold className="size-3.5" />
        タスクを削除
      </button>
    </div>
  );
}

/* ── Main component ── */

export function TaskDetailPopover({
  task,
  open,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
}: Props) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [cachedTask, setCachedTask] = useState<DashboardTask | null>(null);

  // Cache task so content stays visible during close animation
  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
  }
  const displayTask = task ?? cachedTask;

  // Momentio2 pattern: mounted → visible (2-step for CSS transition)
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      document.body.style.overflow = "hidden";
    } else {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 300);
      document.body.style.overflow = "";
      return () => clearTimeout(timer);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!mounted || !displayTask) return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />

      {/* Mobile: bottom sheet */}
      <div
        className={cn(
          "bg-card fixed inset-x-0 bottom-0 z-[70] flex max-h-[85dvh] flex-col rounded-t-2xl shadow-2xl",
          "transition-transform duration-300 ease-out",
          "sm:hidden",
          visible ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex justify-center pt-3 pb-1">
          <PiMinusBold className="text-muted-foreground/40 size-5" />
        </div>

        <div className="border-border flex items-center justify-between border-b px-5 pb-3">
          <h2 className="text-base font-bold">タスク詳細</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="text-muted-foreground hover:text-foreground hover:bg-muted flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors"
            >
              <PiNotePencilBold className="size-3.5" />
              編集
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-muted text-muted-foreground hover:text-foreground flex size-9 items-center justify-center rounded-full transition-colors"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <DetailContent task={displayTask} />
        </div>

        <DetailFooter
          task={displayTask}
          onClose={onClose}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
        />

        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>

      {/* Desktop: side drawer from right */}
      <div
        className={cn(
          "bg-card fixed top-0 right-0 z-[70] hidden h-full w-full max-w-md flex-col shadow-2xl sm:flex",
          "transition-transform duration-300 ease-in-out",
          visible ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="border-border flex items-center justify-between border-b px-6 py-5">
          <h2 className="text-base font-bold">タスク詳細</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition-colors"
            >
              <PiNotePencilBold className="size-4" />
              編集
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 items-center justify-center rounded-lg transition-colors"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
          <DetailContent task={displayTask} />
        </div>

        <DetailFooter
          task={displayTask}
          onClose={onClose}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
        />
      </div>
    </>,
    document.body,
  );
}

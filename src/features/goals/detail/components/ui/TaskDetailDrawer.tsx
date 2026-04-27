"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiFlagBold,
  PiMinusBold,
  PiNotePencilBold,
  PiTrashBold,
  PiXBold,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { Milestone } from "../../types/milestone";
import type { Task, TaskStatus } from "../../types/task";

type Props = {
  task: Task | null;
  open: boolean;
  onClose: () => void;
  milestones: Milestone[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onChangeStatus: (task: Task, status: TaskStatus) => void;
};

const PRIORITY_CONFIG: Record<string, { label: string; dot: string; bg: string }> = {
  high: { label: "高", dot: "bg-red-500", bg: "bg-red-50 text-red-700" },
  medium: { label: "中", dot: "bg-amber-400", bg: "bg-amber-50 text-amber-700" },
  low: { label: "低", dot: "bg-slate-300", bg: "bg-slate-100 text-slate-600" },
};

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()]}）`;
}

/* ── Detail content ── */

const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "未完了" },
  { value: "in_progress", label: "進行中" },
  { value: "done", label: "完了" },
];

function DetailContent({
  task,
  milestones,
  onChangeStatus,
}: {
  task: Task;
  milestones: Milestone[];
  onChangeStatus: (task: Task, status: TaskStatus) => void;
}) {
  const isDone = task.status === "done";
  const priority = task.priority ? PRIORITY_CONFIG[task.priority] : null;
  const deadline = formatDate(task.deadline);
  const milestone = task.milestoneId
    ? (milestones.find((m) => m.id === task.milestoneId) ?? null)
    : null;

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

      {/* ステータス切り替え */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">ステータス</p>
        <div className="bg-muted flex gap-1 rounded-xl p-1">
          {TASK_STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                if (task.status !== opt.value) onChangeStatus(task, opt.value);
              }}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium transition-all",
                task.status === opt.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {priority && (
        <div className="flex flex-wrap gap-2">
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", priority.bg)}>
            <span
              className={cn("mr-1 inline-block size-1.5 rounded-full align-middle", priority.dot)}
            />
            優先度: {priority.label}
          </span>
        </div>
      )}

      <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
        {milestone && (
          <div className="flex items-center gap-3">
            <PiFlagBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">マイルストーン</p>
              <p className="text-sm font-medium">{milestone.title}</p>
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

        {task.scheduledDate && (
          <div className="flex items-center gap-3">
            <PiCalendarBlankBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">予定日</p>
              <p className="text-sm font-medium">{formatDate(task.scheduledDate)}</p>
            </div>
          </div>
        )}

        {isDone && task.completedAt && (
          <div className="flex items-center gap-3">
            <PiCheckCircleBold className="size-4 shrink-0 text-emerald-500" />
            <div>
              <p className="text-muted-foreground text-xs">完了日</p>
              <p className="text-sm font-medium">{formatDate(task.completedAt)}</p>
            </div>
          </div>
        )}

        {!milestone && !deadline && !task.scheduledDate && !(isDone && task.completedAt) && (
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
  onDelete,
}: {
  task: Task;
  onClose: () => void;
  onDelete: (task: Task) => void;
}) {
  return (
    <div className="border-border flex flex-col gap-2 border-t px-5 py-4 sm:px-6">
      <button
        type="button"
        onClick={() => {
          onDelete(task);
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

export function TaskDetailDrawer({
  task,
  open,
  onClose,
  milestones,
  onEdit,
  onDelete,
  onChangeStatus,
}: Props) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [cachedTask, setCachedTask] = useState<Task | null>(null);
  const [optimisticStatus, setOptimisticStatus] = useState<TaskStatus | null>(null);

  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
    setOptimisticStatus(null);
  }
  const baseTask = task ?? cachedTask;
  const displayTask = baseTask
    ? optimisticStatus !== null
      ? { ...baseTask, status: optimisticStatus }
      : baseTask
    : null;

  const handleChangeStatus = (t: Task, status: TaskStatus) => {
    setOptimisticStatus(status);
    onChangeStatus(t, status);
  };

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
              onClick={() => {
                onClose();
                onEdit(displayTask);
              }}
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
          <DetailContent
            task={displayTask}
            milestones={milestones}
            onChangeStatus={handleChangeStatus}
          />
        </div>

        <DetailFooter task={displayTask} onClose={onClose} onDelete={onDelete} />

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
              onClick={() => {
                onClose();
                onEdit(displayTask);
              }}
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
          <DetailContent
            task={displayTask}
            milestones={milestones}
            onChangeStatus={handleChangeStatus}
          />
        </div>

        <DetailFooter task={displayTask} onClose={onClose} onDelete={onDelete} />
      </div>
    </>,
    document.body,
  );
}

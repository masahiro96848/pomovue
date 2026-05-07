"use client";

import { useState } from "react";
import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiFlagBold,
  PiNotePencilBold,
  PiTrashBold,
} from "react-icons/pi";

import { Drawer } from "@shared/components/ui/Drawer";
import { formatDateWithDay } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY } from "../../../constants";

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
  const deadline = task.deadline ? formatDateWithDay(task.deadline) : null;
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

      {task.priority === TASK_PRIORITY.HIGH && (
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-amber-400 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
            重要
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
              <p className="text-sm font-medium">{formatDateWithDay(task.scheduledDate!)}</p>
            </div>
          </div>
        )}

        {isDone && task.completedAt && (
          <div className="flex items-center gap-3">
            <PiCheckCircleBold className="size-4 shrink-0 text-emerald-500" />
            <div>
              <p className="text-muted-foreground text-xs">完了日</p>
              <p className="text-sm font-medium">{formatDateWithDay(task.completedAt!)}</p>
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
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-5">
      <button
        type="button"
        onClick={onEdit}
        className="text-muted-foreground hover:text-foreground hover:bg-muted flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors"
      >
        <PiNotePencilBold className="size-4" />
        編集
      </button>
      <button
        type="button"
        onClick={onDelete}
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

  if (!displayTask) return null;

  return (
    <Drawer open={open} onClose={onClose} title="タスク詳細">
      <DetailContent
        task={displayTask}
        milestones={milestones}
        onChangeStatus={handleChangeStatus}
      />
      <DetailFooter
        onEdit={() => {
          onClose();
          onEdit(displayTask);
        }}
        onDelete={() => {
          onDelete(displayTask);
          onClose();
        }}
      />
    </Drawer>
  );
}

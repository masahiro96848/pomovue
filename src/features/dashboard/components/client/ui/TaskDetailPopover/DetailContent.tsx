"use client";

import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiTargetBold,
  PiTimerBold,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { TASK_STATUS } from "../../../../constants";

import type { DashboardTask } from "../../../../types/dashboard";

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

export function DetailContent({ task }: { task: DashboardTask }) {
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

"use client";

import {
  PiArrowRightBold,
  PiCalendarDotsDuotone,
  PiCheckBold,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { Task } from "../../../types/task";

type Props = {
  task: Task;
  goalColor: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onAddToWeek?: ((task: Task) => void) | undefined;
  isInThisWeek?: boolean | undefined;
};

const PRIORITY_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  high: { bg: "bg-destructive/15", text: "text-destructive", label: "高" },
  medium: { bg: "bg-primary/15", text: "text-primary", label: "中" },
  low: { bg: "bg-muted", text: "text-muted-foreground", label: "低" },
};

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
}

export function TaskListRow({
  task,
  goalColor: _goalColor,
  onEdit,
  onDelete,
  onAddToWeek,
  isInThisWeek,
}: Props) {
  const priorityCfg = task.priority ? PRIORITY_CONFIG[task.priority] : null;
  const isDone = task.status === "done";
  const deadline = task.deadline ? formatDate(task.deadline) : null;

  return (
    <div
      className={cn(
        "group border-border bg-card overflow-hidden rounded-xl border shadow-sm transition-all",
        isDone && "opacity-60",
      )}
    >
      <div className="flex">
        <div className="flex flex-1 items-start gap-3 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span
              className={cn(
                "text-sm leading-snug font-semibold",
                isDone && "text-muted-foreground line-through",
              )}
            >
              {task.title}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {priorityCfg && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    priorityCfg.bg,
                    priorityCfg.text,
                  )}
                >
                  {priorityCfg.label}
                </span>
              )}
              {deadline && !isDone && (
                <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                  <PiCalendarDotsDuotone className="size-3" />
                  {deadline}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!isDone && onAddToWeek && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isInThisWeek) onAddToWeek(task);
                }}
                disabled={isInThisWeek}
                className={cn(
                  "flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors",
                  isInThisWeek
                    ? "bg-emerald-50 text-emerald-600"
                    : "text-primary hover:bg-primary/10",
                )}
                aria-label={isInThisWeek ? "今週に追加済み" : "今週に追加"}
              >
                {isInThisWeek ? (
                  <>
                    <PiCheckBold className="size-3" />
                    <span>追加済</span>
                  </>
                ) : (
                  <>
                    <PiArrowRightBold className="size-3" />
                    <span>今週</span>
                  </>
                )}
              </button>
            )}
            <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(task);
                }}
                className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 items-center justify-center rounded-lg transition-colors"
                aria-label="編集"
              >
                <PiPencilSimpleDuotone className="size-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task);
                }}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive flex size-7 items-center justify-center rounded-lg transition-colors"
                aria-label="削除"
              >
                <PiTrashDuotone className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

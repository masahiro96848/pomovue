"use client";

import { PiCalendarDotsDuotone, PiPencilSimpleDuotone, PiTrashDuotone } from "react-icons/pi";

import { cn } from "@lib/utils";

import type { Task } from "../types";

type Props = {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

const PRIORITY_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  high: { bg: "bg-red-100", text: "text-red-600", label: "高" },
  medium: { bg: "bg-orange-100", text: "text-orange-600", label: "中" },
  low: { bg: "bg-slate-100", text: "text-slate-500", label: "低" },
};

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
}

export function TaskListRow({ task, onEdit, onDelete }: Props) {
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

          <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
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
              className="text-muted-foreground flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-rose-50 hover:text-rose-500"
              aria-label="削除"
            >
              <PiTrashDuotone className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

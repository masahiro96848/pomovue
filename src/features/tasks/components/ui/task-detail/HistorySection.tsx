"use client";

import { PiCheckCircleBold, PiPauseCircleBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { FocusLevel, InterruptionReason, TaskHistoryEntry } from "../../../types/task-history";

type Props = {
  entries: TaskHistoryEntry[];
  isLoading: boolean;
};

const FOCUS_LEVEL_LABEL: Record<FocusLevel, string> = {
  high: "高集中",
  medium: "普通",
  low: "低集中",
};

const INTERRUPTION_LABEL: Record<InterruptionReason, string> = {
  external: "割り込み",
  self: "自己中断",
  meeting: "会議",
  other: "その他",
};

const formatTime = (iso: string): string => {
  const d = new Date(iso);
  const hh = d.getHours().toString().padStart(2, "0");
  const mm = d.getMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
};

const formatDateLabel = (iso: string): string => {
  const d = new Date(iso);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}/${day}（${dayNames[d.getDay()] ?? ""}）`;
};

export const HistorySection = ({ entries, isLoading }: Props) => {
  return (
    <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
      <div className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        履歴
      </div>

      {isLoading && <p className="text-muted-foreground/70 text-sm">履歴を読み込み中...</p>}

      {!isLoading && entries.length === 0 && (
        <p className="text-muted-foreground/70 text-sm">まだ記録がありません</p>
      )}

      {!isLoading && entries.length > 0 && (
        <ul className="flex flex-col gap-2">
          {entries.map((entry) => {
            const isCompleted = entry.completed;
            const Icon = isCompleted ? PiCheckCircleBold : PiPauseCircleBold;
            return (
              <li
                key={entry.id}
                className="border-border bg-card flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm"
              >
                <Icon
                  className={cn(
                    "mt-0.5 size-4 flex-shrink-0",
                    isCompleted ? "text-emerald-500" : "text-amber-500",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-muted-foreground text-xs">
                      {formatDateLabel(entry.startedAt)}
                    </span>
                    <span className="font-semibold">
                      {formatTime(entry.startedAt)} – {formatTime(entry.endedAt)}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      （{entry.durationMinutes} 分）
                    </span>
                  </div>
                  <div className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-2 text-xs">
                    <span
                      className={cn(
                        "font-semibold",
                        isCompleted ? "text-emerald-700" : "text-amber-700",
                      )}
                    >
                      {isCompleted ? "完了" : "中断"}
                    </span>
                    {!isCompleted && entry.interruptionReason && (
                      <span>理由: {INTERRUPTION_LABEL[entry.interruptionReason]}</span>
                    )}
                    {entry.focusLevel && <span>集中度: {FOCUS_LEVEL_LABEL[entry.focusLevel]}</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

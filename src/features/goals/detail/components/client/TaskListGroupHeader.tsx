"use client";

import { PiFlagDuotone, PiTrayDuotone } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { Milestone } from "../../../types/milestone";

type Props = {
  milestone: Milestone | null;
  count: number;
};

export function TaskListGroupHeader({ milestone, count }: Props) {
  if (milestone === null) {
    return (
      <div className="border-border flex items-end gap-3 border-b border-dashed pb-3">
        <PiTrayDuotone className="text-muted-foreground/60 mb-0.5 size-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground/70 text-[10px] font-semibold tracking-[0.16em] uppercase">
            Milestone
          </p>
          <p className="text-muted-foreground mt-0.5 truncate text-base font-bold">
            マイルストーンなし
          </p>
        </div>
        <span className="text-muted-foreground mb-1 shrink-0 text-xs tabular-nums">
          <span className="text-foreground font-bold">{count}</span> 件
        </span>
      </div>
    );
  }

  const isClosed = milestone.status === "closed";

  return (
    <div className="border-border flex items-end gap-3 border-b pb-3">
      <PiFlagDuotone
        className={cn(
          "mb-0.5 size-4 shrink-0",
          isClosed ? "text-muted-foreground" : "text-primary",
        )}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-muted-foreground/70 text-[10px] font-semibold tracking-[0.16em] uppercase">
            Milestone
          </p>
          <span
            className={cn(
              "text-[10px] font-semibold tracking-[0.12em] uppercase",
              isClosed ? "text-muted-foreground" : "text-primary",
            )}
          >
            · {isClosed ? "完了" : "進行中"}
          </span>
        </div>
        <p className="text-foreground mt-0.5 truncate text-base font-bold">{milestone.title}</p>
      </div>
      <span className="text-muted-foreground mb-1 shrink-0 text-xs tabular-nums">
        <span className="text-foreground font-bold">{count}</span> 件
      </span>
    </div>
  );
}

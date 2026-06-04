import { PiTargetDuotone } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";

type InterruptionStats = components["schemas"]["WeekStats"]["interruptionStats"];

type InterruptionStatsSectionProps = {
  data: InterruptionStats;
};

const REASON_LABELS: Record<string, string> = {
  external: "割り込み",
  self: "自己中断",
  meeting: "会議",
  other: "その他",
};

const getFocusRateTone = (rate: number): string => {
  if (rate >= 90) return "text-emerald-600 dark:text-emerald-400";
  if (rate >= 70) return "text-primary";
  return "text-amber-600 dark:text-amber-400";
};

export const InterruptionStatsSection = ({ data }: InterruptionStatsSectionProps) => {
  const totalSessions = data.completedCount + data.interruptedCount;

  if (totalSessions === 0) {
    return (
      <SectionCard title="集中率">
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      </SectionCard>
    );
  }

  const focusRate = 100 - data.interruptionRate;
  const focusRateTone = getFocusRateTone(focusRate);

  return (
    <SectionCard title="集中率">
      <div className="border-border/60 bg-muted/20 mb-4 flex items-center gap-4 rounded-xl border px-4 py-4">
        <PiTargetDuotone className={cn("size-8 shrink-0", focusRateTone)} />
        <div className="flex flex-col">
          <div className="flex items-baseline gap-1.5">
            <span className={cn("text-3xl leading-none font-bold tabular-nums", focusRateTone)}>
              {focusRate}%
            </span>
          </div>
          <span className="text-muted-foreground mt-1.5 text-xs tabular-nums">
            完了 {data.completedCount} / 中断 {data.interruptedCount}（計 {totalSessions} 件）
          </span>
        </div>
      </div>

      {data.byReason.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            中断理由
          </p>
          <div className="flex flex-wrap gap-2">
            {data.byReason.map(({ reason, count }) => (
              <span
                key={reason}
                className="border-border/60 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm"
              >
                <span className="text-foreground font-medium">
                  {REASON_LABELS[reason] ?? reason}
                </span>
                <span className="text-muted-foreground tabular-nums">{count} 件</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
};

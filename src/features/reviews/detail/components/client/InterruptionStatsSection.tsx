import { cn } from "@shared/lib/utils";

import { SectionCard } from "./SectionCard";

import type { InterruptionStats } from "../../../types/review";

type InterruptionStatsSectionProps = {
  data: InterruptionStats;
};

const REASON_LABELS: Record<string, string> = {
  external: "割り込み",
  self: "自己中断",
  meeting: "会議",
  other: "その他",
};

export function InterruptionStatsSection({ data }: InterruptionStatsSectionProps) {
  const totalSessions = data.completedCount + data.interruptedCount;

  if (totalSessions === 0) {
    return (
      <SectionCard title="中断統計">
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      </SectionCard>
    );
  }

  const maxReasonCount = Math.max(...data.byReason.map((r) => r.count), 1);

  return (
    <SectionCard title="中断統計">
      {/* サマリー */}
      <div className="mb-4 flex items-baseline gap-1.5 text-sm">
        <span className="text-foreground font-medium">
          完了 {data.completedCount} / 中断 {data.interruptedCount}
        </span>
        <span className="text-muted-foreground">（中断率 {data.interruptionRate}%）</span>
      </div>

      {/* 理由別内訳 */}
      {data.byReason.length > 0 && (
        <div className="flex flex-col gap-3">
          {data.byReason.map(({ reason, count }) => {
            const percentage = Math.round((count / maxReasonCount) * 100);
            return (
              <div key={reason} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className={cn("font-medium", "text-foreground")}>
                    {REASON_LABELS[reason] ?? reason}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{count} 回</span>
                </div>
                <div className="bg-muted h-2.5 overflow-hidden rounded-full">
                  <div
                    className="bg-primary/40 h-full rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}

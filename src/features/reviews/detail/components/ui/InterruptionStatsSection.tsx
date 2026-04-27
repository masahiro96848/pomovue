import { PiXCircleBold } from "react-icons/pi";

import { SectionCard } from "./SectionCard";

import type { InterruptionStats } from "../../types/review";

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

  return (
    <SectionCard title="中断統計">
      {/* サマリー */}
      <div className="mb-4 flex items-center gap-3 rounded-xl border px-4 py-3">
        <PiXCircleBold className="text-destructive size-5 shrink-0" />
        <div className="flex flex-col">
          <div className="flex items-baseline gap-1.5">
            <span className="text-foreground text-lg font-bold tabular-nums">
              {data.interruptedCount}件
            </span>
            <span className="text-muted-foreground text-xs">
              / {totalSessions}件中
            </span>
          </div>
          <span className="text-muted-foreground text-xs">
            今週のタスクのうち中断されたもの（中断率 {data.interruptionRate}%）
          </span>
        </div>
      </div>

      {/* 理由別内訳 */}
      {data.byReason.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            中断理由の内訳
          </p>
          <div className="flex flex-wrap gap-2">
            {data.byReason.map(({ reason, count }) => (
              <span
                key={reason}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm"
              >
                <span className="text-foreground font-medium">
                  {REASON_LABELS[reason] ?? reason}
                </span>
                <span className="text-muted-foreground tabular-nums">{count}件</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}

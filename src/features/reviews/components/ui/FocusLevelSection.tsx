import { SectionCard } from "./SectionCard";

import type { FocusLevelStat } from "../../types/review";

type FocusLevelSectionProps = {
  data: FocusLevelStat[];
};

const LEVEL_CONFIG = {
  high: { label: "高集中", barClass: "bg-primary", dotClass: "bg-primary" },
  medium: { label: "普通", barClass: "bg-primary/60", dotClass: "bg-primary/60" },
  low: { label: "低集中", barClass: "bg-primary/30", dotClass: "bg-primary/30" },
} as const;

export const FocusLevelSection = ({ data }: FocusLevelSectionProps) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <SectionCard title="集中度の分布">
      {total === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-col gap-4">
          {/* 横スタックバー */}
          <div className="bg-muted flex h-3 overflow-hidden rounded-full">
            {data.map(({ level, percentage }) =>
              percentage > 0 ? (
                <div
                  key={level}
                  className={`${LEVEL_CONFIG[level].barClass} h-full transition-all`}
                  style={{ width: `${percentage}%` }}
                  title={`${LEVEL_CONFIG[level].label} ${percentage}%`}
                />
              ) : null,
            )}
          </div>

          {/* 凡例 + 数値 */}
          <div className="grid grid-cols-3 gap-3">
            {data.map(({ level, count, percentage }) => {
              const cfg = LEVEL_CONFIG[level];
              return (
                <div key={level} className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`size-2.5 shrink-0 rounded-full ${cfg.dotClass}`}
                      aria-hidden
                    />
                    <span className="text-muted-foreground text-xs font-medium">{cfg.label}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-foreground text-xl leading-none font-bold tabular-nums">
                      {percentage}%
                    </span>
                    <span className="text-muted-foreground text-xs tabular-nums">{count} 回</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </SectionCard>
  );
};

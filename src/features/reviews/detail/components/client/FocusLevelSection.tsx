import { cn } from "@shared/lib/utils";

import { SectionCard } from "./SectionCard";

import type { FocusLevelStat } from "../../../types/review";

type FocusLevelSectionProps = {
  data: FocusLevelStat[];
};

const LEVEL_CONFIG = {
  high: { label: "高集中", color: "bg-primary", text: "text-foreground" },
  medium: { label: "普通", color: "bg-primary/60", text: "text-foreground" },
  low: { label: "低集中", color: "bg-primary/30", text: "text-foreground" },
} as const;

export function FocusLevelSection({ data }: FocusLevelSectionProps) {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <SectionCard title="集中度の分布">
      {total === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-col gap-3">
          {data.map(({ level, count, percentage }) => {
            const config = LEVEL_CONFIG[level];
            return (
              <div key={level} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 rounded-full", config.color)} />
                    <span className={cn("font-medium", config.text)}>{config.label}</span>
                  </div>
                  <span className="text-muted-foreground tabular-nums">
                    {count} 回（{percentage}%）
                  </span>
                </div>
                <div className="bg-muted h-2.5 overflow-hidden rounded-full">
                  <div
                    className={cn("h-full rounded-full transition-all", config.color)}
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

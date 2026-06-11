import { PiGaugeBold } from "react-icons/pi";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";

type FocusLevel = components["schemas"]["FocusLevel"];
type FocusLevelStat = components["schemas"]["WeekStats"]["byFocusLevel"][number];

type FocusLevelSectionProps = {
  data: FocusLevelStat[];
};

const LEVEL_CONFIG: Record<FocusLevel, { label: string; barClass: string; dotClass: string }> = {
  high: { label: "高集中", barClass: "bg-primary", dotClass: "bg-primary" },
  medium: { label: "普通", barClass: "bg-primary/60", dotClass: "bg-primary/60" },
  low: { label: "低集中", barClass: "bg-primary/30", dotClass: "bg-primary/30" },
};

export const FocusLevelSection = ({ data }: FocusLevelSectionProps) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <SectionCard
      title="集中度の分布"
      description="集中の質（high / 普通 / low の割合）"
      icon={<PiGaugeBold className="size-4 text-white" />}
      iconBg="bg-violet-500"
    >
      {total === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-col gap-4">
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

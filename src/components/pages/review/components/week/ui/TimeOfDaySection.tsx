import {
  PiCloudSunDuotone,
  PiMoonDuotone,
  PiSunBold,
  PiSunDuotone,
  PiSunHorizonDuotone,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";

type TimeOfDaySlot = components["schemas"]["TimeOfDaySlot"];
type TimeOfDayStat = components["schemas"]["WeekStats"]["byTimeOfDay"][number];

type Props = {
  data: TimeOfDayStat[];
};

const SLOT_CONFIG: Record<
  TimeOfDaySlot,
  {
    label: string;
    range: string;
    icon: React.ComponentType<{ className?: string }>;
    colorClass: string;
    barClass: string;
  }
> = {
  morning: {
    label: "朝",
    range: "6:00–11:59",
    icon: PiSunHorizonDuotone,
    colorClass: "text-amber-500",
    barClass: "bg-amber-500",
  },
  afternoon: {
    label: "昼",
    range: "12:00–17:59",
    icon: PiSunDuotone,
    colorClass: "text-orange-500",
    barClass: "bg-orange-500",
  },
  evening: {
    label: "夜",
    range: "18:00–23:59",
    icon: PiCloudSunDuotone,
    colorClass: "text-violet-500",
    barClass: "bg-violet-500",
  },
  night: {
    label: "深夜",
    range: "0:00–5:59",
    icon: PiMoonDuotone,
    colorClass: "text-blue-500",
    barClass: "bg-blue-500",
  },
};

export const TimeOfDaySection = ({ data }: Props) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const topSlot = total > 0 ? data.reduce((a, b) => (a.count >= b.count ? a : b)) : null;

  return (
    <SectionCard
      title="時間帯別の集中分布"
      description="いつ集中が乗るか（ゴールデンタイム）"
      icon={<PiSunBold className="size-4 text-white" />}
      iconBg="bg-amber-500"
    >
      {total === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-col gap-4">
          {topSlot && topSlot.count > 0 && (
            <div className="border-border/60 bg-muted/20 flex items-center gap-3 rounded-xl border px-3 py-2.5">
              {(() => {
                const cfg = SLOT_CONFIG[topSlot.slot];
                const Icon = cfg.icon;
                return (
                  <>
                    <Icon className={cn("size-6 shrink-0", cfg.colorClass)} />
                    <div className="flex flex-col">
                      <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                        ゴールデンタイム
                      </span>
                      <span className="text-foreground text-base font-bold">
                        {cfg.label} ({cfg.range})
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          <ul className="flex flex-col gap-3">
            {data.map(({ slot, count, percentage }) => {
              const cfg = SLOT_CONFIG[slot];
              const Icon = cfg.icon;
              return (
                <li key={slot} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Icon className={cn("size-4 shrink-0", cfg.colorClass)} />
                      <span className="text-foreground font-medium">{cfg.label}</span>
                      <span className="text-muted-foreground text-xs">{cfg.range}</span>
                    </div>
                    <span className="text-muted-foreground tabular-nums">
                      <span className="text-foreground font-semibold">{count}</span> 回 ·{" "}
                      {percentage}%
                    </span>
                  </div>
                  <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                    <div
                      className={cn("h-full rounded-full transition-all", cfg.barClass)}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </SectionCard>
  );
};

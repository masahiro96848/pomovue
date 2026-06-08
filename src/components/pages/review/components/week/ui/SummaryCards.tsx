import {
  PiArrowDownBold,
  PiArrowUpBold,
  PiClockBold,
  PiLightningBold,
  PiTimerBold,
  PiTrendUpBold,
} from "react-icons/pi";

import { formatMinutes } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import type { components } from "@external/api-client/generated/types";

type WeekSummary = components["schemas"]["WeekSummary"];

type SummaryCardsProps = {
  summary: WeekSummary;
  prevWeekSummary: WeekSummary | null;
};

type CardConfig = {
  key: keyof WeekSummary;
  sublabel: string;
  format: (v: number) => string;
  diffFormat: (v: number) => string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  iconColor: string;
};

const CARDS: CardConfig[] = [
  {
    key: "pomodoroCount",
    sublabel: "合計ポモドーロ",
    format: (v) => `${v} 回`,
    diffFormat: (v) => `${v > 0 ? "+" : "−"}${Math.abs(v)} 回`,
    icon: PiLightningBold,
    gradient: "from-orange-500/15 to-amber-500/10",
    iconColor: "text-orange-500",
  },
  {
    key: "totalMinutes",
    sublabel: "合計作業時間",
    format: (v) => formatMinutes(v),
    diffFormat: (v) => `${v > 0 ? "+" : "−"}${formatMinutes(Math.abs(v))}`,
    icon: PiClockBold,
    gradient: "from-blue-500/15 to-cyan-500/10",
    iconColor: "text-blue-500",
  },
  {
    key: "avgPomodorosPerDay",
    sublabel: "1日平均ポモドーロ",
    format: (v) => `${v} 回`,
    diffFormat: (v) => `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} 回`,
    icon: PiTrendUpBold,
    gradient: "from-violet-500/15 to-purple-500/10",
    iconColor: "text-violet-500",
  },
  {
    key: "avgMinutesPerDay",
    sublabel: "1日平均作業時間",
    format: (v) => formatMinutes(v),
    diffFormat: (v) => `${v > 0 ? "+" : "−"}${formatMinutes(Math.abs(v))}`,
    icon: PiTimerBold,
    gradient: "from-emerald-500/15 to-teal-500/10",
    iconColor: "text-emerald-500",
  },
];

export const SummaryCards = ({ summary, prevWeekSummary }: SummaryCardsProps) => {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map((card) => {
        const { key, sublabel, format, diffFormat, icon: Icon, gradient, iconColor } = card;
        const value = summary[key];
        const prev = prevWeekSummary?.[key] ?? null;
        const diff = prev !== null ? value - prev : null;

        return (
          <div
            key={key}
            className={`flex flex-col gap-2 rounded-xl border bg-gradient-to-br px-4 py-4 ${gradient}`}
          >
            <div className="flex items-center gap-1.5">
              <Icon className={`size-3.5 ${iconColor}`} />
              <span className="text-muted-foreground text-xs font-semibold tracking-[0.12em] uppercase">
                {sublabel}
              </span>
            </div>
            <span className="text-foreground text-xl leading-none font-bold tabular-nums sm:text-2xl">
              {format(value)}
            </span>
            <DiffBadge diff={diff} diffFormat={diffFormat} />
          </div>
        );
      })}
    </div>
  );
};

type DiffBadgeProps = {
  diff: number | null;
  diffFormat: (v: number) => string;
};

const DiffBadge = ({ diff, diffFormat }: DiffBadgeProps) => {
  if (diff === null) {
    return <span className="text-muted-foreground/40 text-[10px] font-medium">先週データなし</span>;
  }
  if (diff === 0) {
    return <span className="text-muted-foreground/60 text-[10px] font-medium">先週と同じ</span>;
  }
  const isUp = diff > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums",
        isUp ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
      )}
    >
      {isUp ? <PiArrowUpBold className="size-2.5" /> : <PiArrowDownBold className="size-2.5" />}
      {diffFormat(diff)}
    </span>
  );
};

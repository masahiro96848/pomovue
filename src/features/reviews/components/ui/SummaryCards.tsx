import {
  PiCaretDownBold,
  PiCaretUpBold,
  PiClockBold,
  PiLightningBold,
  PiTimerBold,
  PiTrendUpBold,
} from "react-icons/pi";

import { formatMinutes } from "@shared/lib/date";

import type { WeeklySummary } from "../../types/review";

type SummaryCardsProps = {
  summary: WeeklySummary;
  prevWeekSummary: WeeklySummary | null;
};

type CardDef = {
  key: keyof WeeklySummary;
  label: string;
  sublabel: string;
  format: (v: number) => string;
  diffFormat: (v: number) => string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  iconColor: string;
};

const CARDS: CardDef[] = [
  {
    key: "pomodoroCount",
    label: "",
    sublabel: "累計ポモドーロ",
    format: (v) => `${v} 回`,
    diffFormat: (v) => `${Math.abs(v)} 回`,
    icon: PiLightningBold,
    gradient: "from-orange-500/15 to-amber-500/10",
    iconColor: "text-orange-500",
  },
  {
    key: "totalMinutes",
    label: "",
    sublabel: "合計作業時間",
    format: (v) => formatMinutes(v),
    diffFormat: (v) => formatMinutes(Math.abs(v)),
    icon: PiClockBold,
    gradient: "from-blue-500/15 to-cyan-500/10",
    iconColor: "text-blue-500",
  },
  {
    key: "avgPomodorosPerDay",
    label: "ポモドーロ",
    sublabel: "1日平均",
    format: (v) => `${v} 回`,
    diffFormat: (v) => `${Math.abs(v)} 回`,
    icon: PiTrendUpBold,
    gradient: "from-violet-500/15 to-purple-500/10",
    iconColor: "text-violet-500",
  },
  {
    key: "avgMinutesPerDay",
    label: "作業時間",
    sublabel: "1日平均",
    format: (v) => formatMinutes(v),
    diffFormat: (v) => formatMinutes(Math.abs(v)),
    icon: PiTimerBold,
    gradient: "from-emerald-500/15 to-teal-500/10",
    iconColor: "text-emerald-500",
  },
];

export const SummaryCards = ({ summary, prevWeekSummary }: SummaryCardsProps) => {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map(
        ({ key, label, sublabel, format, diffFormat, icon: Icon, gradient, iconColor }) => {
          const diff = prevWeekSummary ? summary[key] - prevWeekSummary[key] : null;
          const roundedDiff = diff !== null ? Math.round(diff * 10) / 10 : null;

          return (
            <div
              key={key}
              className={`flex flex-col gap-1 rounded-xl border bg-gradient-to-br px-4 py-4 ${gradient}`}
            >
              <div className="flex items-center gap-1.5">
                <Icon className={`size-3.5 ${iconColor}`} />
                <span className="text-muted-foreground text-xs font-semibold tracking-[0.12em] uppercase">
                  {sublabel}
                </span>
              </div>
              <span className="text-foreground text-xl leading-none font-bold tabular-nums sm:text-2xl">
                {format(summary[key])}
              </span>
              {label && <span className="text-muted-foreground text-xs font-medium">{label}</span>}
              {roundedDiff !== null && roundedDiff !== 0 && (
                <span
                  className={`mt-0.5 flex items-center gap-0.5 text-xs font-medium ${
                    roundedDiff > 0 ? "text-primary" : "text-destructive"
                  }`}
                >
                  {roundedDiff > 0 ? (
                    <PiCaretUpBold className="size-2.5" />
                  ) : (
                    <PiCaretDownBold className="size-2.5" />
                  )}
                  {roundedDiff > 0 ? "+" : "-"}
                  {diffFormat(roundedDiff)}
                </span>
              )}
            </div>
          );
        },
      )}
    </div>
  );
};

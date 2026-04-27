import { PiClockBold, PiLightningBold, PiTimerBold, PiTrendUpBold } from "react-icons/pi";

import type { WeeklySummary } from "../../types/review";

type SummaryCardsProps = {
  summary: WeeklySummary;
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

const CARDS = [
  {
    key: "pomodoroCount" as const,
    label: "",
    sublabel: "累計ポモドーロ",
    format: (v: number) => `${v} 回`,
    icon: PiLightningBold,
    gradient: "from-orange-500/15 to-amber-500/10",
    iconColor: "text-orange-500",
  },
  {
    key: "totalMinutes" as const,
    label: "",
    sublabel: "合計作業時間",
    format: (v: number) => formatMinutes(v),
    icon: PiClockBold,
    gradient: "from-blue-500/15 to-cyan-500/10",
    iconColor: "text-blue-500",
  },
  {
    key: "avgPomodorosPerDay" as const,
    label: "ポモドーロ",
    sublabel: "1日平均",
    format: (v: number) => `${v} 回`,
    icon: PiTrendUpBold,
    gradient: "from-violet-500/15 to-purple-500/10",
    iconColor: "text-violet-500",
  },
  {
    key: "avgMinutesPerDay" as const,
    label: "作業時間",
    sublabel: "1日平均",
    format: (v: number) => formatMinutes(v),
    icon: PiTimerBold,
    gradient: "from-emerald-500/15 to-teal-500/10",
    iconColor: "text-emerald-500",
  },
];

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map(({ key, label, sublabel, format, icon: Icon, gradient, iconColor }) => (
        <div
          key={key}
          className={`flex flex-col gap-1 rounded-xl border bg-gradient-to-br px-4 py-4 ${gradient}`}
        >
          <div className="flex items-center gap-1.5">
            <Icon className={`size-3.5 ${iconColor}`} />
            <span className="text-muted-foreground text-[10px] font-semibold tracking-[0.12em] uppercase">
              {sublabel}
            </span>
          </div>
          <span className="text-foreground text-xl leading-none font-bold tabular-nums sm:text-2xl">
            {format(summary[key])}
          </span>
          {label && <span className="text-muted-foreground text-[11px] font-medium">{label}</span>}
        </div>
      ))}
    </div>
  );
}

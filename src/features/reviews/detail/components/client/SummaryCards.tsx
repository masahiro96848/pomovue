import { PiClockBold, PiLightningBold, PiTimerBold, PiTrendUpBold } from "react-icons/pi";

import type { WeeklySummary } from "../../../types/review";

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
    label: "ポモドーロ",
    sublabel: "合計",
    format: (v: number) => `${v} 回`,
    icon: PiLightningBold,
  },
  {
    key: "totalMinutes" as const,
    label: "作業時間",
    sublabel: "合計",
    format: (v: number) => formatMinutes(v),
    icon: PiClockBold,
  },
  {
    key: "avgPomodorosPerDay" as const,
    label: "ポモドーロ",
    sublabel: "1日平均",
    format: (v: number) => `${v} 回`,
    icon: PiTrendUpBold,
  },
  {
    key: "avgMinutesPerDay" as const,
    label: "作業時間",
    sublabel: "1日平均",
    format: (v: number) => formatMinutes(v),
    icon: PiTimerBold,
  },
];

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map(({ key, label, sublabel, format, icon: Icon }) => (
        <div key={key} className="bg-card flex flex-col gap-1 rounded-xl border px-4 py-4">
          <div className="flex items-center gap-1.5">
            <Icon className="text-primary size-3.5" />
            <span className="text-muted-foreground text-[10px] font-semibold tracking-[0.12em] uppercase">
              {sublabel}
            </span>
          </div>
          <span className="text-foreground text-xl leading-none font-bold tabular-nums sm:text-2xl">
            {format(summary[key])}
          </span>
          <span className="text-muted-foreground text-[11px] font-medium">{label}</span>
        </div>
      ))}
    </div>
  );
}

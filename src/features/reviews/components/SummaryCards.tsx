import { cn } from "@lib/utils";

import type { WeeklySummary } from "../types";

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
    wrapper: "bg-red-50 border-red-200",
    labelColor: "text-red-600",
    valueColor: "text-red-800",
  },
  {
    key: "totalMinutes" as const,
    label: "作業時間",
    sublabel: "合計",
    format: (v: number) => formatMinutes(v),
    wrapper: "bg-blue-50 border-blue-200",
    labelColor: "text-blue-600",
    valueColor: "text-blue-800",
  },
  {
    key: "avgPomodorosPerDay" as const,
    label: "ポモドーロ",
    sublabel: "1日平均",
    format: (v: number) => `${v} 回`,
    wrapper: "bg-amber-50 border-amber-200",
    labelColor: "text-amber-600",
    valueColor: "text-amber-800",
  },
  {
    key: "avgMinutesPerDay" as const,
    label: "作業時間",
    sublabel: "1日平均",
    format: (v: number) => formatMinutes(v),
    wrapper: "bg-emerald-50 border-emerald-200",
    labelColor: "text-emerald-600",
    valueColor: "text-emerald-800",
  },
];

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map(({ key, label, sublabel, format, wrapper, labelColor, valueColor }) => (
        <div key={key} className={cn("flex flex-col gap-1 rounded-xl border px-4 py-4", wrapper)}>
          <span className={cn("text-[10px] font-semibold tracking-[0.12em] uppercase", labelColor)}>
            {sublabel}
          </span>
          <span
            className={cn("text-xl leading-none font-bold tabular-nums sm:text-2xl", valueColor)}
          >
            {format(summary[key])}
          </span>
          <span className={cn("text-[11px] font-medium", labelColor)}>{label}</span>
        </div>
      ))}
    </div>
  );
}

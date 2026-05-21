import { PiArrowDownBold, PiArrowUpBold, PiChartLineUpDuotone } from "react-icons/pi";

import { formatMinutesJa } from "@shared/lib/date";

import { SectionCard } from "./SectionCard";

import type { WeeklySummary } from "../../types/review";

type WeeklyDiffSummaryProps = {
  summary: WeeklySummary;
  prevWeekSummary: WeeklySummary | null;
};

type DiffLine = {
  label: string;
  direction: "up" | "down";
  value: string;
  description: string;
};

function buildDiffLines(current: WeeklySummary, prev: WeeklySummary): DiffLine[] {
  const lines: DiffLine[] = [];

  const pomoDiff = current.pomodoroCount - prev.pomodoroCount;
  if (pomoDiff !== 0) {
    lines.push({
      label: "ポモドーロ",
      direction: pomoDiff > 0 ? "up" : "down",
      value: pomoDiff > 0 ? `+${pomoDiff}回` : `${pomoDiff}回`,
      description: pomoDiff > 0 ? "多く集中できました" : "少なめでした",
    });
  }

  const minutesDiff = current.totalMinutes - prev.totalMinutes;
  if (minutesDiff !== 0) {
    lines.push({
      label: "作業時間",
      direction: minutesDiff > 0 ? "up" : "down",
      value:
        minutesDiff > 0
          ? `+${formatMinutesJa(minutesDiff)}`
          : `-${formatMinutesJa(Math.abs(minutesDiff))}`,
      description: minutesDiff > 0 ? "長く作業しました" : "短めでした",
    });
  }

  const daysDiff = current.activeDays - prev.activeDays;
  if (daysDiff !== 0) {
    lines.push({
      label: "稼働日数",
      direction: daysDiff > 0 ? "up" : "down",
      value: daysDiff > 0 ? `+${daysDiff}日` : `${daysDiff}日`,
      description: daysDiff > 0 ? "多く取り組みました" : "少なめでした",
    });
  }

  return lines;
}

export const WeeklyDiffSummary = ({
  summary,
  prevWeekSummary,
}: WeeklyDiffSummaryProps): React.JSX.Element | null => {
  if (!prevWeekSummary) return null;

  const lines = buildDiffLines(summary, prevWeekSummary);

  return (
    <SectionCard
      title="先週との比較"
      icon={<PiChartLineUpDuotone className="text-primary size-4.5" />}
    >
      {lines.length === 0 ? (
        <p className="text-muted-foreground text-sm">先週と同じペースでした。</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lines.map((line) => (
            <li key={line.label} className="flex items-center gap-3">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                  line.direction === "up"
                    ? "bg-emerald-500/15 text-emerald-600"
                    : "bg-red-500/15 text-red-500"
                }`}
              >
                {line.direction === "up" ? (
                  <PiArrowUpBold className="size-3" />
                ) : (
                  <PiArrowDownBold className="size-3" />
                )}
              </span>
              <span className="text-muted-foreground text-sm">{line.label}</span>
              <span
                className={`text-sm font-bold ${
                  line.direction === "up" ? "text-emerald-600" : "text-red-500"
                }`}
              >
                {line.value}
              </span>
              <span className="text-muted-foreground text-xs">{line.description}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};

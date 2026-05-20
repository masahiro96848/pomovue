import { PiTrendDownBold, PiTrendUpBold } from "react-icons/pi";

import { formatMinutesJa } from "@shared/lib/date";

import type { WeeklySummary } from "../../types/review";

type WeeklyDiffSummaryProps = {
  summary: WeeklySummary;
  prevWeekSummary: WeeklySummary | null;
};

function buildDiffText(current: WeeklySummary, prev: WeeklySummary): string {
  const parts: string[] = [];

  const pomoDiff = current.pomodoroCount - prev.pomodoroCount;
  if (pomoDiff > 0) {
    parts.push(`${pomoDiff}回多く集中`);
  } else if (pomoDiff < 0) {
    parts.push(`${Math.abs(pomoDiff)}回少なめ`);
  }

  const minutesDiff = current.totalMinutes - prev.totalMinutes;
  if (minutesDiff > 0) {
    parts.push(`${formatMinutesJa(minutesDiff)}長く作業`);
  } else if (minutesDiff < 0) {
    parts.push(`${formatMinutesJa(Math.abs(minutesDiff))}短め`);
  }

  if (parts.length === 0) return "先週と同じペース";
  return `先週より ${parts.join("・")}`;
}

function getOverallTrend(current: WeeklySummary, prev: WeeklySummary): "up" | "down" | "same" {
  const pomoDiff = current.pomodoroCount - prev.pomodoroCount;
  const minutesDiff = current.totalMinutes - prev.totalMinutes;

  if (pomoDiff > 0 || minutesDiff > 0) return "up";
  if (pomoDiff < 0 || minutesDiff < 0) return "down";
  return "same";
}

export const WeeklyDiffSummary = ({
  summary,
  prevWeekSummary,
}: WeeklyDiffSummaryProps): React.JSX.Element | null => {
  if (!prevWeekSummary) return null;

  const trend = getOverallTrend(summary, prevWeekSummary);
  const text = buildDiffText(summary, prevWeekSummary);

  return (
    <div
      className={`flex items-center gap-1.5 text-xs font-medium ${
        trend === "up"
          ? "text-primary"
          : trend === "down"
            ? "text-destructive"
            : "text-muted-foreground"
      }`}
    >
      {trend === "up" ? (
        <PiTrendUpBold className="size-3.5 shrink-0" />
      ) : trend === "down" ? (
        <PiTrendDownBold className="size-3.5 shrink-0" />
      ) : null}
      <span>{text}</span>
    </div>
  );
};

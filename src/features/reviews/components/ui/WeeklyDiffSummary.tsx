import { PiCaretDownBold, PiCaretUpBold, PiMinusBold } from "react-icons/pi";

import { formatMinutesJa } from "@shared/lib/date";

import type { WeeklySummary } from "../../types/review";

type WeeklyDiffSummaryProps = {
  summary: WeeklySummary;
  prevWeekSummary: WeeklySummary | null;
};

function buildDiffMessage(current: WeeklySummary, prev: WeeklySummary): string {
  const pomoDiff = current.pomodoroCount - prev.pomodoroCount;
  const minutesDiff = current.totalMinutes - prev.totalMinutes;
  const daysDiff = current.activeDays - prev.activeDays;

  const parts: string[] = [];

  // ポモドーロ数の差分
  if (pomoDiff > 0) {
    parts.push(`ポモドーロが ${pomoDiff} 回増えました`);
  } else if (pomoDiff < 0) {
    parts.push(`ポモドーロが ${Math.abs(pomoDiff)} 回減りました`);
  }

  // 作業時間の差分
  if (minutesDiff > 0) {
    parts.push(`作業時間は ${formatMinutesJa(minutesDiff)} 増加`);
  } else if (minutesDiff < 0) {
    parts.push(`作業時間は ${formatMinutesJa(Math.abs(minutesDiff))} 減少`);
  }

  // 稼働日数の差分
  if (daysDiff > 0) {
    parts.push(`稼働日が ${daysDiff} 日多い週でした`);
  } else if (daysDiff < 0) {
    parts.push(`稼働日が ${Math.abs(daysDiff)} 日少ない週でした`);
  }

  if (parts.length === 0) {
    return "先週と同じペースでした。";
  }

  return `先週と比べて、${parts.join("、")}。`;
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
  const message = buildDiffMessage(summary, prevWeekSummary);

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
        trend === "up"
          ? "border-primary/20 bg-primary/5"
          : trend === "down"
            ? "border-destructive/20 bg-destructive/5"
            : "border-border bg-muted/50"
      }`}
    >
      <div
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
          trend === "up"
            ? "bg-primary/15 text-primary"
            : trend === "down"
              ? "bg-destructive/15 text-destructive"
              : "bg-muted-foreground/15 text-muted-foreground"
        }`}
      >
        {trend === "up" ? (
          <PiCaretUpBold className="size-3" />
        ) : trend === "down" ? (
          <PiCaretDownBold className="size-3" />
        ) : (
          <PiMinusBold className="size-3" />
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs font-medium">先週との比較</span>
        <p className="text-foreground text-sm leading-relaxed">{message}</p>
      </div>
    </div>
  );
};

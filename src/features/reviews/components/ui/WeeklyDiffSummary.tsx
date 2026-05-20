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
  text: string;
};

function buildDiffLines(current: WeeklySummary, prev: WeeklySummary): DiffLine[] {
  const lines: DiffLine[] = [];

  const pomoDiff = current.pomodoroCount - prev.pomodoroCount;
  if (pomoDiff !== 0) {
    lines.push({
      label: "ポモドーロ",
      direction: pomoDiff > 0 ? "up" : "down",
      text:
        pomoDiff > 0 ? `${pomoDiff}回多く集中できました` : `${Math.abs(pomoDiff)}回少なめでした`,
    });
  }

  const minutesDiff = current.totalMinutes - prev.totalMinutes;
  if (minutesDiff !== 0) {
    lines.push({
      label: "作業時間",
      direction: minutesDiff > 0 ? "up" : "down",
      text:
        minutesDiff > 0
          ? `${formatMinutesJa(minutesDiff)}長く作業しました`
          : `${formatMinutesJa(Math.abs(minutesDiff))}短めでした`,
    });
  }

  const daysDiff = current.activeDays - prev.activeDays;
  if (daysDiff !== 0) {
    lines.push({
      label: "稼働日数",
      direction: daysDiff > 0 ? "up" : "down",
      text:
        daysDiff > 0 ? `${daysDiff}日多く取り組みました` : `${Math.abs(daysDiff)}日少なめでした`,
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
            <li key={line.label} className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                  line.direction === "up"
                    ? "bg-primary/15 text-primary"
                    : "bg-destructive/15 text-destructive"
                }`}
              >
                {line.direction === "up" ? (
                  <PiArrowUpBold className="size-2.5" />
                ) : (
                  <PiArrowDownBold className="size-2.5" />
                )}
              </span>
              <div className="flex flex-col">
                <span className="text-muted-foreground text-xs">{line.label}</span>
                <span className="text-foreground text-sm">{line.text}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};

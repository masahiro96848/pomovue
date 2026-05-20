import {
  PiArrowDownBold,
  PiArrowUpBold,
  PiEqualsBold,
  PiTrendDownDuotone,
  PiTrendUpDuotone,
} from "react-icons/pi";

import { formatMinutesJa } from "@shared/lib/date";

import type { WeeklySummary } from "../../types/review";

type WeeklyDiffSummaryProps = {
  summary: WeeklySummary;
  prevWeekSummary: WeeklySummary | null;
};

type DiffItem = {
  label: string;
  diff: number;
  format: (v: number) => string;
};

function buildDiffItems(current: WeeklySummary, prev: WeeklySummary): DiffItem[] {
  return [
    {
      label: "ポモドーロ",
      diff: current.pomodoroCount - prev.pomodoroCount,
      format: (v: number) => `${Math.abs(v)}回`,
    },
    {
      label: "作業時間",
      diff: current.totalMinutes - prev.totalMinutes,
      format: (v: number) => formatMinutesJa(Math.abs(v)),
    },
    {
      label: "稼働日数",
      diff: current.activeDays - prev.activeDays,
      format: (v: number) => `${Math.abs(v)}日`,
    },
  ].filter((item) => item.diff !== 0);
}

function getOverallTrend(current: WeeklySummary, prev: WeeklySummary): "up" | "down" | "same" {
  const pomoDiff = current.pomodoroCount - prev.pomodoroCount;
  const minutesDiff = current.totalMinutes - prev.totalMinutes;

  if (pomoDiff > 0 || minutesDiff > 0) return "up";
  if (pomoDiff < 0 || minutesDiff < 0) return "down";
  return "same";
}

function getTrendMessage(trend: "up" | "down" | "same"): string {
  if (trend === "up") return "先週よりペースアップしています";
  if (trend === "down") return "先週より少しペースダウンしました";
  return "先週と同じペースでした";
}

export const WeeklyDiffSummary = ({
  summary,
  prevWeekSummary,
}: WeeklyDiffSummaryProps): React.JSX.Element | null => {
  if (!prevWeekSummary) return null;

  const trend = getOverallTrend(summary, prevWeekSummary);
  const diffItems = buildDiffItems(summary, prevWeekSummary);
  const message = getTrendMessage(trend);

  return (
    <div
      className={`rounded-xl border p-4 ${
        trend === "up"
          ? "border-primary/20 bg-primary/5"
          : trend === "down"
            ? "border-destructive/20 bg-destructive/5"
            : "border-border bg-muted/30"
      }`}
    >
      {/* ヘッダー: トレンドアイコン + メッセージ */}
      <div className="flex items-center gap-2.5">
        <div
          className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
            trend === "up"
              ? "bg-primary/15 text-primary"
              : trend === "down"
                ? "bg-destructive/15 text-destructive"
                : "bg-muted-foreground/15 text-muted-foreground"
          }`}
        >
          {trend === "up" ? (
            <PiTrendUpDuotone className="size-4.5" />
          ) : trend === "down" ? (
            <PiTrendDownDuotone className="size-4.5" />
          ) : (
            <PiEqualsBold className="size-4" />
          )}
        </div>
        <div>
          <p className="text-foreground text-sm font-semibold">{message}</p>
          <p className="text-muted-foreground text-xs">先週との比較</p>
        </div>
      </div>

      {/* 差分アイテム */}
      {diffItems.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {diffItems.map((item) => (
            <div
              key={item.label}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                item.diff > 0 ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
              }`}
            >
              {item.diff > 0 ? (
                <PiArrowUpBold className="size-3" />
              ) : (
                <PiArrowDownBold className="size-3" />
              )}
              {item.label} {item.diff > 0 ? "+" : "-"}
              {item.format(item.diff)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

import {
  PiArrowDownBold,
  PiArrowUpBold,
  PiCalendarCheckBold,
  PiClockBold,
  PiLightningBold,
  PiTargetBold,
} from "react-icons/pi";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";

import { ChartContainer } from "@shared/components/ui/Chart";
import { formatMinutes } from "@shared/lib/date";
import { computeGrowthRadar } from "@shared/lib/radar";
import { cn } from "@shared/lib/utils";

import type { components } from "@external/api-client/generated/types";
import type { ChartConfig } from "@shared/components/ui/Chart";

type WeeklyReportWeek = components["schemas"]["WeeklyReportWeek"];

type Props = {
  weeks: WeeklyReportWeek[];
  weeklyPomodoroGoal: number | null;
};

const chartConfig = {
  current: { label: "直近週", color: "var(--chart-1)" },
  previous: { label: "前週", color: "var(--color-muted-foreground)" },
} satisfies ChartConfig;

const computeOverall = (scores: number[]): number =>
  Math.round(scores.reduce((total, score) => total + score, 0) / Math.max(scores.length, 1));

const toShortLabel = (weekStartDate: string): string =>
  `${Number(weekStartDate.slice(5, 7))}/${Number(weekStartDate.slice(8, 10))} 週`;

type StatBlockProps = {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  sub?: string;
};

const StatBlock = ({ icon, iconBg, label, value, sub }: StatBlockProps) => (
  <div className="flex items-center gap-3">
    <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", iconBg)}>
      {icon}
    </div>
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-muted-foreground text-[11px] font-semibold">{label}</span>
      <span className="text-foreground text-xl leading-tight font-bold tabular-nums">
        {value}
        {sub && <span className="text-muted-foreground ml-1 text-xs font-semibold">{sub}</span>}
      </span>
    </div>
  </div>
);

/**
 * 成長サマリー: 期間の合計 stat + 成長レーダーの直近週 vs 前週比較を 1 セクションに集約。
 * 5 軸の算出は /review と同一の computeGrowthRadar（@shared/lib/radar）を週ごとに適用する。
 */
export const GrowthSummarySection = ({ weeks, weeklyPomodoroGoal }: Props) => {
  const currentWeek = weeks[weeks.length - 1];
  if (!currentWeek) return null;
  const previousWeek = weeks.length >= 2 ? weeks[weeks.length - 2] : undefined;

  const totalPomodoros = weeks.reduce((total, week) => total + week.summary.pomodoroCount, 0);
  const totalMinutes = weeks.reduce((total, week) => total + week.summary.totalMinutes, 0);
  const activeDays = weeks.reduce((total, week) => total + week.summary.activeDays, 0);
  const plannedTotal = weeks.reduce((total, week) => total + week.plannedPomodoros, 0);
  const plannedDoneTotal = weeks.reduce((total, week) => total + week.plannedDonePomodoros, 0);
  const plannedRate = plannedTotal > 0 ? Math.round((plannedDoneTotal / plannedTotal) * 100) : null;

  const currentAxes = computeGrowthRadar(
    currentWeek.summary,
    currentWeek.stats,
    weeklyPomodoroGoal,
  );
  const previousAxes = previousWeek
    ? computeGrowthRadar(previousWeek.summary, previousWeek.stats, weeklyPomodoroGoal)
    : null;

  const data = currentAxes.map((axis, index) => ({
    label: axis.label,
    current: axis.score,
    previous: previousAxes?.[index]?.score ?? 0,
  }));
  const currentOverall = computeOverall(currentAxes.map((axis) => axis.score));
  const previousOverall = previousAxes
    ? computeOverall(previousAxes.map((axis) => axis.score))
    : null;

  return (
    <section className="bg-card rounded-2xl border p-5 sm:p-6">
      <h3 className="text-foreground mb-4 text-base font-semibold">成長サマリー</h3>

      <div className="border-border/70 mb-5 grid grid-cols-2 gap-x-4 gap-y-4 border-b pb-5 sm:grid-cols-4">
        <StatBlock
          icon={<PiLightningBold className="size-4 text-white" />}
          iconBg="bg-amber-500"
          label="合計ポモドーロ"
          value={String(totalPomodoros)}
          sub="回"
        />
        <StatBlock
          icon={<PiClockBold className="size-4 text-white" />}
          iconBg="bg-blue-500"
          label="合計集中時間"
          value={formatMinutes(totalMinutes)}
        />
        <StatBlock
          icon={<PiCalendarCheckBold className="size-4 text-white" />}
          iconBg="bg-emerald-500"
          label="アクティブ日"
          value={String(activeDays)}
          sub={`/ ${weeks.length * 7}日`}
        />
        <StatBlock
          icon={<PiTargetBold className="size-4 text-white" />}
          iconBg="bg-orange-500"
          label="予定消化率"
          value={plannedRate === null ? "—" : String(plannedRate)}
          sub={plannedRate === null ? "計画なし" : "%"}
        />
      </div>

      <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
        <div className="w-full max-w-[320px] shrink-0">
          <ChartContainer config={chartConfig} className="aspect-square w-full">
            <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid />
              <PolarAngleAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 600 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              {previousAxes && (
                <Radar
                  dataKey="previous"
                  stroke="var(--color-previous)"
                  fill="var(--color-previous)"
                  fillOpacity={0.08}
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
              )}
              <Radar
                dataKey="current"
                stroke="var(--color-current)"
                fill="var(--color-current)"
                fillOpacity={0.25}
                strokeWidth={2}
                dot={{ r: 2.5, fillOpacity: 1 }}
              />
            </RadarChart>
          </ChartContainer>
          <div className="text-muted-foreground mt-1 flex justify-center gap-4 text-[11px] font-medium">
            <span className="flex items-center gap-1.5">
              <span className="bg-chart-1 inline-block h-0.5 w-4 rounded-full" />
              {toShortLabel(currentWeek.weekStartDate)}（総合 {currentOverall}）
            </span>
            {previousWeek && previousOverall !== null && (
              <span className="flex items-center gap-1.5">
                <span className="bg-muted-foreground/60 inline-block h-px w-4 border-t border-dashed" />
                {toShortLabel(previousWeek.weekStartDate)}（総合 {previousOverall}）
              </span>
            )}
          </div>
        </div>

        <div className="w-full min-w-0 flex-1">
          {currentAxes.map((axis, index) => {
            const diff = previousAxes ? axis.score - (previousAxes[index]?.score ?? 0) : null;
            return (
              <div
                key={axis.key}
                className="border-border/70 flex items-baseline gap-3 border-b py-2 text-sm last:border-b-0"
              >
                <span className="text-muted-foreground w-16 shrink-0 text-xs font-bold">
                  {axis.label}
                </span>
                <span className="text-foreground w-9 shrink-0 text-right text-[15px] font-bold tabular-nums">
                  {axis.score}
                </span>
                {diff === null ? (
                  <span className="text-muted-foreground/50 text-xs">前週データなし</span>
                ) : diff === 0 ? (
                  <span className="text-muted-foreground/60 text-xs font-medium">前週と同じ</span>
                ) : (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-bold tabular-nums",
                      diff > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400",
                    )}
                  >
                    {diff > 0 ? (
                      <PiArrowUpBold className="size-2.5" />
                    ) : (
                      <PiArrowDownBold className="size-2.5" />
                    )}
                    {diff > 0 ? "+" : "−"}
                    {Math.abs(diff)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

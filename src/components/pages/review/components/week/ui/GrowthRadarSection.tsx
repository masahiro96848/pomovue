import { PiArrowDownBold, PiArrowUpBold } from "react-icons/pi";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";

import { ChartContainer } from "@shared/components/ui/Chart";
import { formatMinutes } from "@shared/lib/date";
import { computeGrowthRadar } from "@shared/lib/radar";
import { cn } from "@shared/lib/utils";

import { generateAxisInsights } from "../../../shared/insights";

import type { components } from "@external/api-client/generated/types";
import type { ChartConfig } from "@shared/components/ui/Chart";
import type { GrowthRadarAxisKey } from "@shared/lib/radar";

type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];
type WeekPlanSummary = components["schemas"]["WeekPlanSummary"];

type Props = {
  summary: WeekSummary;
  prevWeekSummary: WeekSummary | null;
  stats: WeekStats;
  planSummary: WeekPlanSummary | null;
  weeklyPomodoroGoal: number | null;
};

type PolarAngleTickProps = {
  x?: string | number;
  y?: string | number;
  textAnchor?: string;
  payload?: { value?: string | number };
};

const buildBiasNote = (biasPercent: number): string =>
  biasPercent >= 0 ? "見積より多く実行" : "見積に未達";

const chartConfig = {
  score: { label: "スコア", color: "var(--chart-1)" },
} satisfies ChartConfig;

// 軸名 hover の tooltip（意味 + 算出式）。screens.md「データ算出仕様」が正
const AXIS_DESCRIPTIONS: Record<GrowthRadarAxisKey, string> = {
  focusVolume: "集中量 = 完了ポモ ÷ 週間目標（未設定は 25）。週の集中の総量が目標に届いたか",
  consistency: "継続 = 稼働日数 ÷ 7。毎日続けられたか（習慣の安定度）",
  focusQuality: "集中度 = byFocusLevel の加重平均（high×100 / medium×60 / low×30）。集中の質",
  stability: "安定 = 100 − 中断率。セッションが 1 件もない週は 0",
  goalAlignment: "目標傾注 = ゴール紐付きポモ ÷ 全ポモ。集中がゴールに向いていたか",
};

const Sparkline = ({ values }: { values: number[] }) => {
  const max = Math.max(...values, 1);
  const lastIndex = Math.max(values.length - 1, 1);
  const points = values
    .map((value, index) => `${(index / lastIndex) * 72},${24 - (value / max) * 18}`)
    .join(" ");
  return (
    <svg width="72" height="26" viewBox="0 0 72 26" className="shrink-0" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const ActiveDayDots = ({ flags }: { flags: boolean[] }) => (
  <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
    {flags.map((isActive, index) => (
      <span
        key={index}
        className={cn("size-2 rounded-full", isActive ? "bg-primary" : "bg-border")}
      />
    ))}
  </div>
);

const DiffLabel = ({ diff, format }: { diff: number | null; format: (v: number) => string }) => {
  if (diff === null)
    return <span className="text-muted-foreground/50 text-[11px] font-medium">先週データなし</span>;
  if (diff === 0)
    return <span className="text-muted-foreground/60 text-[11px] font-medium">先週と同じ</span>;
  const isUp = diff > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-bold tabular-nums",
        isUp ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
      )}
    >
      {isUp ? <PiArrowUpBold className="size-2.5" /> : <PiArrowDownBold className="size-2.5" />}
      {format(Math.abs(diff))} 先週比
    </span>
  );
};

/**
 * 成長レーダー hero（Warm Orange グラデバンド）。レーダー左 + 読み解き右 + KPI + band-stats。
 * 全指標が既存 WeekSummary / WeekStats から算出（API 変更なし）。
 * 仕様・算出式の正は docs/development/screens.md の週次レビュー「データ算出仕様」。
 */
export const GrowthRadarSection = ({
  summary,
  prevWeekSummary,
  stats,
  planSummary,
  weeklyPomodoroGoal,
}: Props) => {
  const axes = computeGrowthRadar(summary, stats, weeklyPomodoroGoal);
  const overallScore = Math.round(
    axes.reduce((total, axis) => total + axis.score, 0) / axes.length,
  );
  const insights = generateAxisInsights(summary, stats, weeklyPomodoroGoal, prevWeekSummary);
  const scoreByLabel = new Map(axes.map((axis) => [axis.label, axis.score]));

  const focusRate = 100 - stats.interruptionStats.interruptionRate;
  const plannedRate =
    planSummary && planSummary.plannedPomodoros > 0
      ? Math.round((planSummary.plannedDonePomodoros / planSummary.plannedPomodoros) * 100)
      : null;
  const estimateAccuracy = planSummary?.estimateAccuracy ?? null;
  const biasLabel = estimateAccuracy
    ? `${estimateAccuracy.biasPercent >= 0 ? "+" : "−"}${Math.abs(estimateAccuracy.biasPercent)}%`
    : null;
  const biasNote = estimateAccuracy ? buildBiasNote(estimateAccuracy.biasPercent) : null;
  const dayCounts = stats.byDayOfWeek.map((entry) => entry.count);
  const activeDayFlags = stats.byDayOfWeek.map((entry) => entry.count > 0);
  const pomodoroDiff = prevWeekSummary
    ? summary.pomodoroCount - prevWeekSummary.pomodoroCount
    : null;
  const minutesDiff = prevWeekSummary ? summary.totalMinutes - prevWeekSummary.totalMinutes : null;

  // 頂点ごとに「軸ラベル + スコア数字」の 2 行を描く（SVG text）
  const renderAngleTick = ({ x, y, textAnchor, payload }: PolarAngleTickProps) => {
    const label = String(payload?.value ?? "");
    const score = scoreByLabel.get(label) ?? 0;
    const anchor = (textAnchor ?? "middle") as "inherit" | "start" | "middle" | "end";
    return (
      <text x={x} y={y} textAnchor={anchor}>
        <tspan className="fill-muted-foreground text-[11px] font-semibold">{label}</tspan>
        <tspan x={x} dy={16} className="fill-foreground text-[13px] font-bold tabular-nums">
          {score}
        </tspan>
      </text>
    );
  };

  return (
    <section className="border-primary/15 from-primary/15 via-primary/5 to-background overflow-hidden rounded-2xl border bg-gradient-to-br px-5 py-6 sm:px-8">
      <div className="flex flex-col items-center gap-6 lg:flex-row lg:gap-10">
        {/* 左: 総合スコア + レーダー */}
        <div className="flex w-full max-w-[360px] flex-col items-center text-center lg:w-[44%] lg:shrink-0">
          <p className="text-primary text-[11px] font-bold tracking-[0.2em] uppercase">
            Growth Radar
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-foreground text-5xl font-bold tabular-nums">{overallScore}</span>
            <span className="text-muted-foreground text-sm font-medium">
              / 100 ・ 今週の総合スコア
            </span>
          </div>
          <ChartContainer config={chartConfig} className="mt-1 aspect-square w-full">
            <RadarChart data={axes} cx="50%" cy="50%" outerRadius="68%">
              <PolarGrid />
              <PolarAngleAxis dataKey="label" tick={renderAngleTick} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                dataKey="score"
                stroke="var(--color-score)"
                fill="var(--color-score)"
                fillOpacity={0.3}
                strokeWidth={2}
                dot={{ r: 3, fillOpacity: 1 }}
              />
            </RadarChart>
          </ChartContainer>
        </div>

        {/* 右: 読み解き + KPI */}
        <div className="w-full min-w-0 flex-1">
          <p className="text-primary text-[11px] font-bold tracking-[0.2em] uppercase">
            今週の読み解き
          </p>
          <div className="mt-2">
            {axes.map((axis) => (
              <div
                key={axis.key}
                className="border-border/70 flex items-baseline gap-3 border-b py-2 text-sm last:border-b-0"
              >
                <span className="group text-primary decoration-primary/50 relative w-16 shrink-0 cursor-help font-bold underline decoration-dotted underline-offset-4">
                  {axis.label}
                  <span className="bg-popover text-popover-foreground border-border pointer-events-none absolute bottom-full left-0 z-20 mb-2 hidden w-64 rounded-lg border px-3 py-2 text-xs leading-relaxed font-medium shadow-xl group-hover:block">
                    {AXIS_DESCRIPTIONS[axis.key]}
                  </span>
                </span>
                <span className="text-foreground w-9 shrink-0 text-right text-[15px] font-bold tabular-nums">
                  {axis.score}
                </span>
                <span className="text-muted-foreground min-w-0 text-[13px]">
                  {insights[axis.key]}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <div className="border-border bg-card min-w-[140px] flex-1 rounded-xl border px-4 py-2.5">
              <p className="text-muted-foreground text-[10.5px] font-bold">集中率</p>
              <p className="text-foreground text-xl font-bold tabular-nums">
                {focusRate}
                <span className="text-muted-foreground ml-0.5 text-[11px] font-bold">%</span>
              </p>
              <p className="text-muted-foreground text-[10.5px]">
                完了 {stats.interruptionStats.completedCount} / 中断{" "}
                {stats.interruptionStats.interruptedCount}
              </p>
            </div>
            <div className="border-border bg-card min-w-[140px] flex-1 rounded-xl border px-4 py-2.5">
              <p className="text-muted-foreground text-[10.5px] font-bold">予定消化率</p>
              <p className="text-foreground text-xl font-bold tabular-nums">
                {plannedRate === null ? "—" : plannedRate}
                {plannedRate !== null && (
                  <span className="text-muted-foreground ml-0.5 text-[11px] font-bold">%</span>
                )}
              </p>
              <p className="text-muted-foreground text-[10.5px]">
                {planSummary && plannedRate !== null
                  ? `計画消化 ${planSummary.plannedDonePomodoros} / 見積 ${planSummary.plannedPomodoros} pomo`
                  : "見積つきの計画なし"}
              </p>
            </div>
            <div className="border-border bg-card min-w-[140px] flex-1 rounded-xl border px-4 py-2.5">
              <p className="text-muted-foreground text-[10.5px] font-bold">見積り精度</p>
              <p className="text-foreground text-xl font-bold tabular-nums">
                {estimateAccuracy ? estimateAccuracy.accuracyScore : "—"}
                {estimateAccuracy && (
                  <span className="text-muted-foreground ml-0.5 text-[11px] font-bold">点</span>
                )}
              </p>
              <p className="text-muted-foreground text-[10.5px]">
                {estimateAccuracy ? `偏り ${biasLabel}（${biasNote}）` : "見積つきの計画なし"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* band-stats */}
      <div className="border-border/70 mt-6 grid gap-3 border-t pt-5 sm:grid-cols-3">
        <div className="border-border bg-card flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
          <div>
            <p className="text-muted-foreground text-[11px] font-semibold">合計ポモドーロ</p>
            <p className="text-foreground text-[22px] leading-tight font-bold tabular-nums">
              {summary.pomodoroCount}
              <span className="text-muted-foreground ml-1 text-xs font-semibold">回</span>
            </p>
            <DiffLabel diff={pomodoroDiff} format={(v) => `${v} 回`} />
          </div>
          <Sparkline values={dayCounts} />
        </div>
        <div className="border-border bg-card flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
          <div>
            <p className="text-muted-foreground text-[11px] font-semibold">合計作業時間</p>
            <p className="text-foreground text-[22px] leading-tight font-bold tabular-nums">
              {formatMinutes(summary.totalMinutes)}
            </p>
            <DiffLabel diff={minutesDiff} format={(v) => formatMinutes(v)} />
          </div>
          <Sparkline values={dayCounts} />
        </div>
        <div className="border-border bg-card flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
          <div>
            <p className="text-muted-foreground text-[11px] font-semibold">最長連続稼働</p>
            <p className="text-foreground text-[22px] leading-tight font-bold tabular-nums">
              {stats.maxStreak}
              <span className="text-muted-foreground ml-1 text-xs font-semibold">日</span>
            </p>
            <p className="text-muted-foreground/60 text-[11px] font-medium">今週の稼働日</p>
          </div>
          <ActiveDayDots flags={activeDayFlags} />
        </div>
      </div>
    </section>
  );
};

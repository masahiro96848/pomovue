"use client";

import { DEFAULT_GOAL_COLOR } from "@features/goals/list/lib/goal-display";
import { cn } from "@shared/lib/utils";

import type { WeeklyTrendBucket } from "../../../types/goal-stats";

type Props = {
  weeks: WeeklyTrendBucket[];
  color: string | null;
};

const TOP_PAD_RATIO = 0.2;

const formatWeekLabel = (weekStart: string): string => {
  const d = new Date(`${weekStart}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export const WeeklyTrendChart = ({ weeks, color }: Props) => {
  const lineColor = color ?? DEFAULT_GOAL_COLOR;
  const max = Math.max(1, ...weeks.map((w) => w.pomodoroCount));

  const points = weeks.map((w, i) => {
    const x = weeks.length <= 1 ? 50 : (i / (weeks.length - 1)) * 100;
    const y = 100 - (w.pomodoroCount / max) * (1 - TOP_PAD_RATIO) * 100;
    return { x, y, ...w };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath = `M 0,100 ${points.map((p) => `L ${p.x},${p.y}`).join(" ")} L 100,100 Z`;
  const gradientId = `weekly-trend-fill-${lineColor.replace("#", "")}`;

  return (
    <div className="border-border bg-card flex flex-col gap-5 rounded-2xl border p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-xs font-semibold tracking-[0.12em] uppercase">
          Weekly Pomodoros
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">直近 {weeks.length} 週</span>
      </div>

      {/* スパークライン */}
      <div className="relative h-24 w-full sm:h-28">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.35" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
            </linearGradient>
          </defs>

          <path d={areaPath} fill={`url(#${gradientId})`} />

          <polyline
            points={polylinePoints}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />

          {points.map((p, idx) => {
            const isCurrent = idx === points.length - 1;
            return (
              <circle
                key={p.weekStart}
                cx={p.x}
                cy={p.y}
                r={isCurrent ? 3 : 2}
                fill={lineColor}
                stroke="white"
                strokeWidth={isCurrent ? 1.8 : 1.2}
                vectorEffect="non-scaling-stroke"
              >
                <title>{`${formatWeekLabel(p.weekStart)} 週 — ${p.pomodoroCount} pomo`}</title>
              </circle>
            );
          })}
        </svg>
      </div>

      {/* 各週ラベル: 値 + 日付 */}
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}
      >
        {points.map((p, idx) => {
          const isCurrent = idx === points.length - 1;
          return (
            <div key={p.weekStart} className="flex flex-col items-center gap-0.5">
              <span
                className={cn(
                  "text-base font-semibold tabular-nums",
                  isCurrent ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {p.pomodoroCount}
              </span>
              <span
                className={cn(
                  "text-[11px] font-medium tabular-nums",
                  isCurrent ? "text-primary font-semibold" : "text-muted-foreground/70",
                )}
              >
                {isCurrent ? "今週" : formatWeekLabel(p.weekStart)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

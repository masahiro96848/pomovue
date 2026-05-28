"use client";

import { DEFAULT_GOAL_COLOR } from "@features/goals/list/lib/goal-display";

import type { WeeklyTrendBucket } from "../../../types/goal-stats";

type Props = {
  weeks: WeeklyTrendBucket[];
  color: string | null;
};

const MIN_BAR_HEIGHT_RATIO = 0.04;

const formatWeekLabel = (weekStart: string): string => {
  const d = new Date(`${weekStart}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export const WeeklyTrendChart = ({ weeks, color }: Props) => {
  const barColor = color ?? DEFAULT_GOAL_COLOR;
  const max = Math.max(1, ...weeks.map((w) => w.pomodoroCount));
  const total = weeks.reduce((sum, w) => sum + w.pomodoroCount, 0);
  const lastWeek = weeks[weeks.length - 1];
  const isCurrentEmpty = !lastWeek || lastWeek.pomodoroCount === 0;

  return (
    <div className="border-border bg-card flex flex-col gap-4 rounded-2xl border p-5 sm:p-6">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground text-xs font-semibold tracking-[0.12em] uppercase">
            Weekly Pomodoros
          </span>
          <span className="text-foreground text-base font-semibold">直近 {weeks.length} 週</span>
        </div>
        <div className="text-muted-foreground text-xs tabular-nums">合計 {total} pomo</div>
      </div>

      <div className="flex h-32 items-end gap-1.5 sm:h-40 sm:gap-2">
        {weeks.map((w, idx) => {
          const ratio = w.pomodoroCount / max;
          const heightPct = Math.max(MIN_BAR_HEIGHT_RATIO, ratio) * 100;
          const isCurrent = idx === weeks.length - 1;
          return (
            <div
              key={w.weekStart}
              className="group/bar relative flex flex-1 flex-col items-center justify-end gap-1"
              title={`${formatWeekLabel(w.weekStart)} 週 — ${w.pomodoroCount} pomo`}
            >
              <div
                className="w-full rounded-md transition-opacity hover:opacity-80"
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: barColor,
                  opacity: w.pomodoroCount === 0 ? 0.18 : isCurrent ? 1 : 0.7,
                }}
              />
              {isCurrent && (
                <span className="text-muted-foreground absolute -top-5 text-[10px] font-semibold tabular-nums">
                  {w.pomodoroCount}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-muted-foreground flex justify-between text-[10px] tabular-nums">
        <span>{weeks[0] ? formatWeekLabel(weeks[0].weekStart) : ""}</span>
        {isCurrentEmpty ? (
          <span className="text-muted-foreground/60">今週まだ未投入</span>
        ) : (
          <span className="text-foreground font-semibold">今週</span>
        )}
      </div>
    </div>
  );
};

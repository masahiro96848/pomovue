"use client";

import { useEffect, useState } from "react";

import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { fetchTodayPomodoroStats } from "../../../fetchers/fetchTodayPomodoroStats";

import type { TodayPomodoroStats } from "../../../fetchers/fetchTodayPomodoroStats";

type Props = {
  todayStr: string;
  estimatedTotal: number;
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}分`;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

export function TodayPomodoroProgress({ todayStr, estimatedTotal }: Props) {
  const [stats, setStats] = useState<TodayPomodoroStats>({ completedCount: 0, totalMinutes: 0 });
  const { onSessionComplete } = usePomodoro();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchTodayPomodoroStats(todayStr)
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        // silently fail
      });
    return () => {
      cancelled = true;
    };
  }, [todayStr, refreshKey]);

  useEffect(() => {
    return onSessionComplete(() => {
      setRefreshKey((k) => k + 1);
    });
  }, [onSessionComplete]);

  const { completedCount, totalMinutes } = stats;
  const ratio = estimatedTotal > 0 ? completedCount / estimatedTotal : 0;
  const pct = Math.min(100, Math.round(ratio * 100));
  const barColor = ratio >= 0.8 ? "bg-green-500" : ratio >= 0.5 ? "bg-primary" : "bg-primary/60";

  return (
    <div className="border-border/60 flex items-center gap-3 rounded-xl border bg-white px-3 py-2 shadow-sm sm:px-4">
      <span className="text-lg sm:text-xl">🍅</span>
      <div className="flex flex-col">
        <div className="flex items-baseline gap-1">
          <span className="text-foreground text-lg font-extrabold tabular-nums sm:text-xl">
            {completedCount}
          </span>
          {estimatedTotal > 0 && (
            <span className="text-muted-foreground text-xs font-medium">/ {estimatedTotal}回</span>
          )}
        </div>
        {totalMinutes > 0 && (
          <span className="text-muted-foreground text-[11px]">{formatMinutes(totalMinutes)}</span>
        )}
      </div>
      {estimatedTotal > 0 && (
        <div className="flex flex-col items-end gap-0.5">
          <div className="bg-muted h-2 w-16 overflow-hidden rounded-full sm:w-20">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-muted-foreground text-[10px] tabular-nums">{pct}%</span>
        </div>
      )}
    </div>
  );
}

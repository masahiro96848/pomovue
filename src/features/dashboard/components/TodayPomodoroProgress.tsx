"use client";

import { useEffect, useState } from "react";

import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { fetchTodayPomodoroStats } from "../fetchers/fetchTodayPomodoroStats";

import type { TodayPomodoroStats } from "../fetchers/fetchTodayPomodoroStats";

type Props = {
  todayStr: string;
  estimatedTotal: number;
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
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

  // 色: 50%未満は通常、50-79%はprimary、80%以上はgreen
  const barColor = ratio >= 0.8 ? "bg-green-500" : ratio >= 0.5 ? "bg-primary" : "bg-primary/60";

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 text-sm font-bold">
        <span>🍅</span>
        <span className="text-foreground">
          {completedCount}
          {estimatedTotal > 0 && (
            <span className="text-muted-foreground font-normal">/{estimatedTotal}</span>
          )}
        </span>
        {totalMinutes > 0 && (
          <span className="text-muted-foreground text-xs font-normal">
            | {formatMinutes(totalMinutes)}
          </span>
        )}
      </div>
      {estimatedTotal > 0 && (
        <div className="bg-muted h-2 w-24 overflow-hidden rounded-full">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

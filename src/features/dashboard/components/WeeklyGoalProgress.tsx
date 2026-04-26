"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { loadPomodoroSettings } from "@features/timer/constants/pomodoro-settings";
import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { fetchWeeklyPomodoroStats } from "../fetchers/fetchWeeklyPomodoroStats";

import type { WeeklyPomodoroStats } from "../fetchers/fetchWeeklyPomodoroStats";

type Props = {
  weekStart: string;
  weekEnd: string;
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}分`;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

export function WeeklyGoalProgress({ weekStart, weekEnd }: Props) {
  const [stats, setStats] = useState<WeeklyPomodoroStats>({ completedCount: 0, totalMinutes: 0 });
  const { onSessionComplete } = usePomodoro();
  const [refreshKey, setRefreshKey] = useState(0);

  const weeklyGoal = loadPomodoroSettings().weeklyGoalPomodoros;
  const notifiedKey = `pomovue:weekly-goal-notified:${weekStart}`;

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchWeeklyPomodoroStats(weekStart, weekEnd);
      setStats(data);
    } catch {
      // silently fail
    }
  }, [weekStart, weekEnd]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStats();
  }, [loadStats, refreshKey]);

  useEffect(() => {
    return onSessionComplete(() => {
      setRefreshKey((k) => k + 1);
    });
  }, [onSessionComplete]);

  // 目標達成時のお祝い（同じ週で1回だけ通知）
  useEffect(() => {
    const alreadyNotified = sessionStorage.getItem(notifiedKey) === "true";
    if (stats.completedCount >= weeklyGoal && !alreadyNotified && stats.completedCount > 0) {
      sessionStorage.setItem(notifiedKey, "true");
      toast.success("週間目標を達成しました！", { duration: 5000 });
    }
  }, [stats.completedCount, weeklyGoal, notifiedKey]);

  const { completedCount, totalMinutes } = stats;
  const ratio = weeklyGoal > 0 ? completedCount / weeklyGoal : 0;
  const pct = Math.min(100, Math.round(ratio * 100));
  const barColor = ratio >= 1 ? "bg-green-500" : ratio >= 0.6 ? "bg-primary" : "bg-primary/60";

  return (
    <div className="border-border/60 flex items-center gap-3 rounded-xl border bg-white px-3 py-2 shadow-sm sm:px-4">
      <span className="text-lg sm:text-xl">📅</span>
      <div className="flex flex-col">
        <div className="flex items-baseline gap-1">
          <span className="text-foreground text-lg font-extrabold tabular-nums sm:text-xl">
            {completedCount}
          </span>
          <span className="text-muted-foreground text-xs font-medium">/ {weeklyGoal}回</span>
        </div>
        {totalMinutes > 0 && (
          <span className="text-muted-foreground text-[11px]">{formatMinutes(totalMinutes)}</span>
        )}
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <div className="bg-muted h-2 w-16 overflow-hidden rounded-full sm:w-20">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-muted-foreground text-[10px] tabular-nums">{pct}%</span>
      </div>
    </div>
  );
}

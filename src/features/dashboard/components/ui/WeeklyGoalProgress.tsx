"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { loadPomodoroSettings } from "@features/pomodoroTimer/constants/pomodoro-settings";
import { usePomodoro } from "@features/pomodoroTimer/hooks/usePomodoro";

import { useGetWeeklyPomodoroStats } from "../../hooks/query/useGetWeeklyPomodoroStats";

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
  const { data: stats, refetch } = useGetWeeklyPomodoroStats(weekStart, weekEnd);
  const { onSessionComplete } = usePomodoro();
  const goalReachedRef = useRef(false);

  const weeklyGoal = loadPomodoroSettings().weeklyGoalPomodoros;

  useEffect(() => {
    return onSessionComplete(() => {
      refetch();
    });
  }, [onSessionComplete, refetch]);

  // 目標達成時のお祝い
  useEffect(() => {
    if (stats.completedCount >= weeklyGoal && !goalReachedRef.current && stats.completedCount > 0) {
      goalReachedRef.current = true;
      toast.success("週間目標を達成しました！", { duration: 5000 });
    }
  }, [stats.completedCount, weeklyGoal]);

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

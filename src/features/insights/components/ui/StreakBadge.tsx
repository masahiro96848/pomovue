"use client";

import { useEffect } from "react";
import { PiFireBold } from "react-icons/pi";

import { usePomodoro } from "@features/pomodoroTimer/hooks/usePomodoro";

import { useGetStreak } from "../../hooks/query/useGetStreak";

export function StreakBadge() {
  const { data, refetch } = useGetStreak();
  const { onSessionComplete } = usePomodoro();

  // Refresh when a pomodoro completes
  useEffect(() => {
    return onSessionComplete(() => {
      refetch();
    });
  }, [onSessionComplete, refetch]);

  if (data === null || data.currentStreak === 0) return null;

  return (
    <div className="flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-orange-600">
      <PiFireBold className="size-3.5" />
      <span className="text-xs font-bold tabular-nums">{data.currentStreak}日連続</span>
    </div>
  );
}

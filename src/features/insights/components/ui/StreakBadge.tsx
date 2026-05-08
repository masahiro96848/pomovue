"use client";

import { useEffect } from "react";
import { PiFireBold } from "react-icons/pi";

import { usePomodoro } from "@features/pomodoro-timer/hooks/usePomodoro";

import { useGetStreak } from "../../hooks/query/useGetStreak";

export const StreakBadge = () => {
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
    <div className="flex items-center gap-1.5 rounded-lg bg-orange-50 px-3 py-2 text-orange-600">
      <PiFireBold className="size-4" />
      <span className="text-sm font-bold tabular-nums">{data.currentStreak}日連続</span>
    </div>
  );
};

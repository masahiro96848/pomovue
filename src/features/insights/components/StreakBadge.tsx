"use client";

import { useEffect, useState } from "react";
import { PiFireBold } from "react-icons/pi";

import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { fetchStreak } from "../fetchers/fetchStreak";

export function StreakBadge() {
  const [streak, setStreak] = useState<number | null>(null);
  const { onSessionComplete } = usePomodoro();

  useEffect(() => {
    let cancelled = false;
    fetchStreak()
      .then((data) => {
        if (!cancelled) setStreak(data.currentStreak);
      })
      .catch(() => {
        // silently fail
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Refresh when a pomodoro completes
  useEffect(() => {
    return onSessionComplete(() => {
      fetchStreak()
        .then((data) => setStreak(data.currentStreak))
        .catch(() => {});
    });
  }, [onSessionComplete]);

  if (streak === null || streak === 0) return null;

  return (
    <div className="flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-orange-600">
      <PiFireBold className="size-3.5" />
      <span className="text-xs font-bold tabular-nums">{streak}日連続</span>
    </div>
  );
}

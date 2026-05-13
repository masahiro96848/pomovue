"use client";

import { useEffect } from "react";

import { usePomodoro } from "@features/pomodoro-timer/hooks/usePomodoro";
import { formatMinutes } from "@shared/lib/date";

import {
  fetchTodayPomodoroStats,
  useGetTodayPomodoroStats,
} from "../../../hooks/query/useGetTodayPomodoroStats";

type Props = {
  todayStr: string;
};

export type TodayPomodoroProgressViewProps = {
  completedCount: number;
  totalMinutes: number;
};

export const TodayPomodoroProgressView = ({
  completedCount,
  totalMinutes,
}: TodayPomodoroProgressViewProps) => {
  return (
    <div className="border-border/60 flex flex-col gap-1 rounded-xl border bg-white px-3 py-2 shadow-sm sm:px-4">
      <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        Today
      </span>
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-1.5">
          <span className="text-lg sm:text-xl">🍅</span>
          <span className="text-foreground text-lg font-extrabold tabular-nums sm:text-xl">
            {completedCount}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-lg sm:text-xl">⏱</span>
          <span className="text-foreground text-sm font-bold tabular-nums sm:text-base">
            {formatMinutes(totalMinutes)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const TodayPomodoroProgress = ({ todayStr }: Props) => {
  const { data: stats, setData } = useGetTodayPomodoroStats(todayStr);
  const { onSessionComplete } = usePomodoro();

  useEffect(() => {
    return onSessionComplete(() => {
      fetchTodayPomodoroStats(todayStr).then(setData);
    });
  }, [onSessionComplete, todayStr, setData]);

  return (
    <TodayPomodoroProgressView
      completedCount={stats.completedCount}
      totalMinutes={stats.totalMinutes}
    />
  );
};

import { useEffect } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { formatMinutes } from "@shared/lib/date";

import { useGetTodayPomodoroStats } from "../hooks/useGetTodayPomodoroStats";
import { usePomodoro } from "../hooks/usePomodoro";
import { pomodoroKeys } from "../queryKeys";

import type { ReactElement } from "react";

type ViewProps = {
  completedCount: number;
  totalMinutes: number;
};

const TodayPomodoroProgressView = ({ completedCount, totalMinutes }: ViewProps): ReactElement => (
  <div className="border-border/60 hidden h-9 items-center gap-2.5 rounded-full border bg-white px-3 shadow-sm sm:flex">
    <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
      Today
    </span>
    <span className="flex items-center gap-1">
      <span className="text-sm leading-none">🍅</span>
      <span className="text-foreground text-sm font-bold tabular-nums">{completedCount}</span>
    </span>
    <span className="flex items-center gap-1">
      <span className="text-sm leading-none">⏱</span>
      <span className="text-foreground text-sm font-bold tabular-nums">
        {formatMinutes(totalMinutes)}
      </span>
    </span>
  </div>
);

export const TodayPomodoroProgress = (): ReactElement => {
  const { data } = useGetTodayPomodoroStats();
  const { onSessionComplete } = usePomodoro();
  const queryClient = useQueryClient();

  // ポモドーロ完了・中断のたびに今日の集計を再取得する。
  useEffect(() => {
    return onSessionComplete(() => {
      queryClient.invalidateQueries({ queryKey: pomodoroKeys.todayStats() });
    });
  }, [onSessionComplete, queryClient]);

  return (
    <TodayPomodoroProgressView
      completedCount={data?.completedCount ?? 0}
      totalMinutes={data?.totalMinutes ?? 0}
    />
  );
};

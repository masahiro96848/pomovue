"use client";

import { formatSeconds } from "@shared/lib/date";

import { POMODORO_STATUS } from "../../context/PomodoroContext";
import { usePomodoro } from "../../hooks/usePomodoro";
import { CircularProgress } from "./CircularProgress";

export const CompactTimer = () => {
  const { state, isPaused } = usePomodoro();
  const isBreak = state.status === POMODORO_STATUS.BREAK;
  const progress = state.totalDuration > 0 ? 1 - state.timeRemaining / state.totalDuration : 0;
  const timerLabel = isBreak ? "休憩" : state.taskTitle || null;

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <div className="relative flex size-10 shrink-0 items-center justify-center">
        <CircularProgress
          progress={progress}
          size={40}
          strokeWidth={3}
          isBreak={isBreak}
          isPaused={isPaused}
        />
        <span className="absolute text-xs">{isBreak ? "☕" : "🍅"}</span>
      </div>
      <span className="text-foreground font-mono text-xs font-bold tabular-nums sm:text-sm">
        {formatSeconds(state.timeRemaining)}
      </span>
      {timerLabel && (
        <span className="text-muted-foreground hidden max-w-[120px] truncate text-xs font-medium sm:inline">
          {timerLabel}
        </span>
      )}
    </div>
  );
};

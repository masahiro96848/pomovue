"use client";

import { useEffect, useRef } from "react";
import { PiPauseBold, PiPlayBold, PiStopBold } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";
import { formatSeconds } from "@shared/lib/date";

import { BREAK_TIPS, WORK_MESSAGES } from "../../constants/break-tips";
import { POMODORO_STATUS } from "../../context/PomodoroContext";
import { usePomodoro } from "../../hooks/usePomodoro";
import { CircularProgress } from "./CircularProgress";

type Props = {
  onClose: () => void;
};

export const ExpandedPanel = ({ onClose }: Props) => {
  const { state, isPaused, pausePomodoro, resumePomodoro, stopPomodoro, stopBreak } = usePomodoro();
  const isBreak = state.status === POMODORO_STATUS.BREAK;
  const progress = state.totalDuration > 0 ? 1 - state.timeRemaining / state.totalDuration : 0;

  const breakTipRef = useRef<HTMLSpanElement>(null);
  const workMessageRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isBreak && breakTipRef.current) {
      const tips = BREAK_TIPS;
      breakTipRef.current.textContent =
        tips.length > 0 ? (tips[Math.floor(Math.random() * tips.length)] ?? "") : "";
    }
  }, [isBreak, state.status]);

  useEffect(() => {
    if (!isBreak && !isPaused && workMessageRef.current) {
      workMessageRef.current.textContent =
        WORK_MESSAGES[Math.floor(Math.random() * WORK_MESSAGES.length)] ?? "";
    }
  }, [isBreak, isPaused, state.status]);

  const isBreakEndingSoon = isBreak && state.timeRemaining <= 30 && state.timeRemaining > 0;

  const statusEmoji = (): string => {
    if (isBreak) return isBreakEndingSoon ? "⏰" : "☕";
    if (isPaused) return "⏸️";
    return "🍅";
  };

  const statusMessage = isBreak ? (
    <p className="text-foreground text-sm font-bold">
      {isBreakEndingSoon ? "もうすぐ作業再開です" : "ちょっと休憩"}
    </p>
  ) : isPaused ? (
    <p className="text-muted-foreground text-sm font-bold">中断中...</p>
  ) : (
    <p className="text-foreground text-sm font-bold">
      <span ref={workMessageRef} />
    </p>
  );

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Panel */}
      <div
        className="border-border bg-card animate-in fade-in slide-in-from-top-2 fixed inset-x-3 top-16 z-50 overflow-y-auto rounded-2xl border p-6 shadow-xl duration-200 sm:inset-x-auto sm:right-4 sm:w-80"
        style={{ maxHeight: "calc(100dvh - 5rem)" }}
      >
        {/* Status */}
        <div className="mb-4 text-center">
          <span className="mb-1 block text-2xl">{statusEmoji()}</span>
          {statusMessage}
          {!isBreak && state.taskTitle && (
            <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">{state.taskTitle}</p>
          )}
          {isBreak && !isBreakEndingSoon && (
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
              💡 <span ref={breakTipRef} />
            </p>
          )}
        </div>

        {/* Circular timer */}
        <div className="relative mx-auto mb-4 flex size-[160px] items-center justify-center sm:size-[200px]">
          <CircularProgress
            progress={progress}
            size={200}
            strokeWidth={8}
            isBreak={isBreak}
            isPaused={isPaused}
          />
          <div className="absolute flex flex-col items-center">
            <span className="text-foreground font-mono text-4xl leading-none font-black tabular-nums">
              {formatSeconds(state.timeRemaining)}
            </span>
            <span className="text-muted-foreground mt-1.5 text-sm">
              / {formatSeconds(state.totalDuration)}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-2">
          {isBreak && (
            <Button
              variant="secondary"
              onClick={() => {
                stopBreak();
                onClose();
              }}
            >
              <PiStopBold className="size-4" />
              休憩を終了
            </Button>
          )}
          {!isBreak && isPaused && (
            <Button onClick={resumePomodoro}>
              <PiPlayBold className="size-4" />
              再開
            </Button>
          )}
          {!isBreak && !isPaused && (
            <Button variant="secondary" onClick={pausePomodoro}>
              <PiPauseBold className="size-4" />
              一時停止
            </Button>
          )}
          {!isBreak && (
            <Button
              variant="ghost-destructive"
              onClick={() => {
                stopPomodoro();
                onClose();
              }}
            >
              <PiStopBold className="size-4" />
              やめる
            </Button>
          )}
        </div>
      </div>
    </>
  );
};

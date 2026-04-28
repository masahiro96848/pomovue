"use client";

import { useEffect, useRef } from "react";
import { PiPauseBold, PiPlayBold, PiSkipForwardBold, PiStopBold } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { formatSeconds } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { BREAK_TIPS, LONG_BREAK_TIPS } from "../../constants/break-tips";
import { loadPomodoroSettings } from "../../constants/pomodoro-settings";
import { usePomodoro } from "../../hooks/usePomodoro";
import { CircularProgress } from "../ui/CircularProgress";

type Props = {
  onClose: () => void;
};

export function ExpandedPanel({ onClose }: Props) {
  const {
    state,
    isPaused,
    pausePomodoro,
    resumePomodoro,
    stopPomodoro,
    skipBreak,
    extendBreak,
    shortenBreak,
  } = usePomodoro();
  const isBreak = state.status === "short_break" || state.status === "long_break";
  const progress = state.totalDuration > 0 ? 1 - state.timeRemaining / state.totalDuration : 0;

  const breakTipRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (isBreak && breakTipRef.current) {
      const tips = state.status === "long_break" ? LONG_BREAK_TIPS : BREAK_TIPS;
      breakTipRef.current.textContent =
        tips.length > 0 ? (tips[Math.floor(Math.random() * tips.length)] ?? "") : "";
    }
  }, [isBreak, state.status]);

  const isAlmostDone = isBreak && state.timeRemaining <= 30 && state.timeRemaining > 0;

  const statusEmoji = isBreak
    ? state.status === "long_break"
      ? "🎊"
      : isAlmostDone
        ? "⏰"
        : "☕"
    : isPaused
      ? "⏸️"
      : "🍅";

  const statusText = isBreak
    ? isAlmostDone
      ? "もうすぐ作業再開です"
      : state.status === "long_break"
        ? "お疲れさま! 4セッション完了"
        : "ちょっと休憩"
    : isPaused
      ? "止まっています"
      : "作業中...がんばれ!";

  const handleSkipBreak = (): void => {
    toast("休憩を取ることで次の集中力が上がります", {
      icon: "💡",
      duration: 3000,
    });
    skipBreak();
  };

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
          <span className="mb-1 block text-2xl">{statusEmoji}</span>
          <p
            className={cn(
              "text-sm font-bold",
              isPaused && !isBreak ? "text-muted-foreground" : "text-foreground",
            )}
          >
            {statusText}
          </p>
          {isBreak && !isAlmostDone && (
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

        {/* Session progress */}
        <div className="mb-4 flex items-center justify-center gap-3">
          {Array.from({ length: loadPomodoroSettings().sessionsBeforeLongBreak }, (_, i) => (
            <span
              key={i}
              className={cn(
                "flex size-10 items-center justify-center rounded-full text-sm font-bold transition-all",
                i < state.sessionCount
                  ? "bg-primary text-white shadow-sm"
                  : i === state.sessionCount && !isBreak
                    ? "bg-primary/20 text-primary ring-primary/30 ring-2"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {i < state.sessionCount ? "✓" : i + 1}
            </span>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-2">
          {isBreak ? (
            <>
              <Button variant="secondary" size="sm" onClick={shortenBreak}>
                -2分
              </Button>
              <Button onClick={handleSkipBreak}>
                <PiSkipForwardBold className="size-4" />
                スキップ
              </Button>
              <Button variant="secondary" size="sm" onClick={extendBreak}>
                +5分
              </Button>
            </>
          ) : isPaused ? (
            <Button onClick={resumePomodoro}>
              <PiPlayBold className="size-4" />
              再開
            </Button>
          ) : (
            <Button variant="secondary" onClick={pausePomodoro}>
              <PiPauseBold className="size-4" />
              一時停止
            </Button>
          )}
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
        </div>
      </div>
    </>
  );
}

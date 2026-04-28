"use client";

import { useEffect, useRef, useState } from "react";
import { PiPauseBold, PiPlayBold, PiSkipForwardBold, PiStopBold } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { formatSeconds } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { BREAK_TIPS, LONG_BREAK_TIPS } from "../../constants/break-tips";
import { loadPomodoroSettings } from "../../constants/pomodoro-settings";
import { usePomodoro } from "../../hooks/usePomodoro";

function CircularProgress({
  progress,
  size,
  strokeWidth,
  isBreak,
  isPaused,
}: {
  progress: number;
  size: number;
  strokeWidth: number;
  isBreak: boolean;
  isPaused: boolean;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${size} ${size}`}
      className={cn("-rotate-90", isPaused && "animate-pulse")}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-primary/15"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className={cn("transition-all duration-1000", isBreak ? "text-primary/60" : "text-primary")}
      />
    </svg>
  );
}

function CompactTimer() {
  const { state, isPaused } = usePomodoro();
  const isBreak = state.status === "short_break" || state.status === "long_break";
  const progress = state.totalDuration > 0 ? 1 - state.timeRemaining / state.totalDuration : 0;

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <div className="relative flex size-8 shrink-0 items-center justify-center">
        <CircularProgress
          progress={progress}
          size={32}
          strokeWidth={3}
          isBreak={isBreak}
          isPaused={isPaused}
        />
        <span className="absolute text-[9px]">{isBreak ? "☕" : "🍅"}</span>
      </div>
      <span className="text-foreground font-mono text-xs font-bold tabular-nums sm:text-sm">
        {formatSeconds(state.timeRemaining)}
      </span>
      {isBreak && (
        <span className="text-muted-foreground hidden text-xs font-medium sm:inline">
          {state.status === "long_break" ? "長い休憩" : "休憩"}
        </span>
      )}
    </div>
  );
}

function ExpandedPanel({ onClose }: { onClose: () => void }) {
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
      // 配列が空の場合の考慮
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
        {/* 設定値に基づく動的チップ数 */}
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

export function PomodoroTimer() {
  const { state } = usePomodoro();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  if (state.status === "idle") {
    return null;
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="border-border hover:bg-muted/50 flex min-h-[44px] items-center rounded-xl border px-2.5 py-1.5 transition-colors"
      >
        <CompactTimer />
      </button>

      {isExpanded && <ExpandedPanel onClose={() => setIsExpanded(false)} />}
    </div>
  );
}

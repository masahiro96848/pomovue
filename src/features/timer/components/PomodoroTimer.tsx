"use client";

import { useState } from "react";

import { usePomodoro } from "../hooks/usePomodoro";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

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
    <svg width={size} height={size} className={`-rotate-90 ${isPaused ? "animate-pulse" : ""}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className={isBreak ? "text-primary/15" : "text-primary/15"}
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
        className={`transition-all duration-1000 ${isBreak ? "text-primary/60" : "text-primary"}`}
      />
    </svg>
  );
}

function CompactTimer() {
  const { state, isPaused } = usePomodoro();
  const isBreak = state.status === "short_break" || state.status === "long_break";
  const progress = state.totalDuration > 0 ? 1 - state.timeRemaining / state.totalDuration : 0;

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex items-center justify-center">
        <CircularProgress
          progress={progress}
          size={32}
          strokeWidth={3}
          isBreak={isBreak}
          isPaused={isPaused}
        />
        <span className="absolute text-[9px]">{isBreak ? "☕" : "🍅"}</span>
      </div>
      <div className="flex flex-col">
        <span className="text-foreground font-mono text-sm leading-tight font-bold tabular-nums">
          {formatTime(state.timeRemaining)}
        </span>
        <span className="text-muted-foreground max-w-[100px] truncate text-[10px] leading-tight">
          {isBreak ? (state.status === "long_break" ? "長い休憩" : "休憩中") : state.taskTitle}
        </span>
      </div>
    </div>
  );
}

function ExpandedPanel({ onClose }: { onClose: () => void }) {
  const { state, isPaused, pausePomodoro, resumePomodoro, stopPomodoro, skipBreak } = usePomodoro();
  const isBreak = state.status === "short_break" || state.status === "long_break";
  const progress = state.totalDuration > 0 ? 1 - state.timeRemaining / state.totalDuration : 0;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Panel */}
      <div className="border-border bg-card animate-in fade-in slide-in-from-top-2 absolute top-full right-0 z-50 mt-2 w-72 rounded-2xl border p-5 shadow-xl duration-200">
        {/* Status label */}
        <div className="mb-4 text-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isBreak
                ? "bg-primary/10 text-primary/70"
                : isPaused
                  ? "bg-muted text-muted-foreground"
                  : "bg-primary/10 text-primary"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                isPaused
                  ? "bg-muted-foreground animate-pulse"
                  : isBreak
                    ? "bg-primary/60"
                    : "bg-primary"
              }`}
            />
            {isBreak
              ? state.status === "long_break"
                ? "長い休憩"
                : "小休憩"
              : isPaused
                ? "一時停止中"
                : "集中中"}
          </span>
        </div>

        {/* Circular timer */}
        <div className="relative mx-auto mb-4 flex size-36 items-center justify-center">
          <CircularProgress
            progress={progress}
            size={144}
            strokeWidth={6}
            isBreak={isBreak}
            isPaused={isPaused}
          />
          <div className="absolute flex flex-col items-center">
            <span className="text-foreground font-mono text-3xl leading-none font-black tabular-nums">
              {formatTime(state.timeRemaining)}
            </span>
            <span className="text-muted-foreground mt-1 text-xs">
              / {formatTime(state.totalDuration)}
            </span>
          </div>
        </div>

        {/* Task info */}
        <div className="mb-4 text-center">
          {state.goalColor && (
            <span
              className="mx-auto mb-1.5 inline-block max-w-full truncate rounded px-2 py-0.5 text-[10px] font-semibold text-white"
              style={{ backgroundColor: state.goalColor }}
            >
              {/* Goal name is not stored, show as color badge */}
            </span>
          )}
          <p className="text-foreground truncate text-sm font-semibold">{state.taskTitle}</p>
        </div>

        {/* Session dots */}
        <div className="mb-4 flex items-center justify-center gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs transition-all ${
                  i < state.sessionCount
                    ? "bg-primary text-white shadow-sm"
                    : i === state.sessionCount && !isBreak
                      ? "bg-primary/20 text-primary ring-primary/30 ring-2"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {i < state.sessionCount ? "✓" : i + 1}
              </span>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-2">
          {isBreak ? (
            <button
              type="button"
              onClick={skipBreak}
              className="bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="5 4 15 12 5 20 5 4" />
                <line x1="19" y1="5" x2="19" y2="19" />
              </svg>
              スキップ
            </button>
          ) : isPaused ? (
            <button
              type="button"
              onClick={resumePomodoro}
              className="bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
              再開
            </button>
          ) : (
            <button
              type="button"
              onClick={pausePomodoro}
              className="bg-muted hover:bg-muted/80 text-foreground flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
              一時停止
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              stopPomodoro();
              onClose();
            }}
            className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
            停止
          </button>
        </div>
      </div>
    </>
  );
}

export function PomodoroTimer() {
  const { state } = usePomodoro();
  const [isExpanded, setIsExpanded] = useState(false);

  if (state.status === "idle") return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="border-border hover:bg-muted/50 flex items-center rounded-xl border px-2.5 py-1.5 transition-colors"
      >
        <CompactTimer />
      </button>

      {isExpanded && <ExpandedPanel onClose={() => setIsExpanded(false)} />}
    </div>
  );
}

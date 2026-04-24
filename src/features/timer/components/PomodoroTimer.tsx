"use client";

import { usePomodoro } from "../hooks/usePomodoro";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function SessionDots({ count, total }: { count: number; total: number }) {
  return (
    <span className="flex items-center gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`inline-block size-2 rounded-full transition-all ${
            i < count ? "bg-white shadow-sm shadow-white/50" : "bg-white/30"
          }`}
        />
      ))}
    </span>
  );
}

export function PomodoroTimer() {
  const { state, isPaused, pausePomodoro, resumePomodoro, stopPomodoro, skipBreak } = usePomodoro();

  if (state.status === "idle") return null;

  const isBreak = state.status === "short_break" || state.status === "long_break";

  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm shadow-lg ${
        isBreak
          ? "bg-gradient-to-r from-teal-500 to-emerald-400 shadow-teal-500/25"
          : "bg-gradient-to-r from-red-500 to-orange-400 shadow-red-500/25"
      }`}
    >
      {/* Goal color dot + task title */}
      {state.goalColor && (
        <span
          className="inline-block size-2.5 shrink-0 rounded-full ring-2 ring-white/40"
          style={{ backgroundColor: state.goalColor }}
        />
      )}
      <span className="max-w-[120px] truncate text-xs font-semibold text-white">
        {isBreak ? (state.status === "long_break" ? "長い休憩" : "休憩中") : state.taskTitle}
      </span>

      {/* Timer */}
      <span className="font-mono text-base font-black text-white tabular-nums drop-shadow-sm">
        {formatTime(state.timeRemaining)}
      </span>

      {/* Session dots */}
      <SessionDots count={state.sessionCount} total={4} />

      {/* Controls */}
      <div className="flex items-center gap-1">
        {isBreak ? (
          <button
            type="button"
            onClick={skipBreak}
            className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            title="休憩をスキップ"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="5 4 15 12 5 20 5 4" />
              <line x1="19" y1="5" x2="19" y2="19" />
            </svg>
          </button>
        ) : isPaused ? (
          <button
            type="button"
            onClick={resumePomodoro}
            className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            title="再開"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="6 3 20 12 6 21 6 3" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={pausePomodoro}
            className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            title="一時停止"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={stopPomodoro}
          className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
          title="停止"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

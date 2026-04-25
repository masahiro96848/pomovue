"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BREAK_TIPS, LONG_BREAK_TIPS } from "../constants/break-tips";
import { fetchTodayTasks } from "../fetchers/fetchTodayTasks";
import { usePomodoro } from "../hooks/usePomodoro";

import type { TodayTask } from "../fetchers/fetchTodayTasks";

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
      <span className="text-foreground font-mono text-sm font-bold tabular-nums">
        {formatTime(state.timeRemaining)}
      </span>
      {isBreak && (
        <span className="text-muted-foreground text-[10px] font-medium">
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
      breakTipRef.current.textContent = tips[Math.floor(Math.random() * tips.length)] ?? "";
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

  const handleSkipBreak = () => {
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
        className="border-border bg-card animate-in fade-in slide-in-from-top-2 fixed top-16 right-4 z-50 w-80 overflow-y-auto rounded-2xl border p-6 shadow-xl duration-200"
        style={{ maxHeight: "calc(100vh - 5rem)" }}
      >
        {/* Status */}
        <div className="mb-4 text-center">
          <span className="mb-1 block text-2xl">{statusEmoji}</span>
          <p
            className={`text-sm font-bold ${
              isPaused && !isBreak ? "text-muted-foreground" : "text-foreground"
            }`}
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
        <div
          className="relative mx-auto mb-4 flex items-center justify-center"
          style={{ width: 200, height: 200 }}
        >
          <CircularProgress
            progress={progress}
            size={200}
            strokeWidth={8}
            isBreak={isBreak}
            isPaused={isPaused}
          />
          <div className="absolute flex flex-col items-center">
            <span className="text-foreground font-mono text-4xl leading-none font-black tabular-nums">
              {formatTime(state.timeRemaining)}
            </span>
            <span className="text-muted-foreground mt-1.5 text-sm">
              / {formatTime(state.totalDuration)}
            </span>
          </div>
        </div>

        {/* Session progress */}
        <div className="mb-4 flex items-center justify-center gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <span
              key={i}
              className={`flex size-10 items-center justify-center rounded-full text-sm font-bold transition-all ${
                i < state.sessionCount
                  ? "bg-primary text-white shadow-sm"
                  : i === state.sessionCount && !isBreak
                    ? "bg-primary/20 text-primary ring-primary/30 ring-2"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {i < state.sessionCount ? "✓" : i + 1}
            </span>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-2">
          {isBreak ? (
            <>
              <button
                type="button"
                onClick={shortenBreak}
                className="bg-muted hover:bg-muted/80 text-foreground rounded-xl px-3 py-2.5 text-xs font-bold whitespace-nowrap transition-colors"
              >
                -2分
              </button>
              <button
                type="button"
                onClick={handleSkipBreak}
                className="bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white transition-colors"
              >
                <svg
                  width="16"
                  height="16"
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
              <button
                type="button"
                onClick={extendBreak}
                className="bg-muted hover:bg-muted/80 text-foreground rounded-xl px-3 py-2.5 text-xs font-bold whitespace-nowrap transition-colors"
              >
                +5分
              </button>
            </>
          ) : isPaused ? (
            <button
              type="button"
              onClick={resumePomodoro}
              className="bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white transition-colors"
            >
              <svg
                width="16"
                height="16"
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
              className="bg-muted hover:bg-muted/80 text-foreground flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-colors"
            >
              <svg
                width="16"
                height="16"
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
            className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-colors"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
            やめる
          </button>
        </div>
      </div>
    </>
  );
}

function TaskSelectorPanel({ onClose }: { onClose: () => void }) {
  const { startPomodoro } = usePomodoro();
  const [tasks, setTasks] = useState<TodayTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchTodayTasks()
      .then((result) => {
        if (!cancelled) setTasks(result);
      })
      .catch(() => {
        // silently fail
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelect = (task: TodayTask) => {
    startPomodoro({
      id: task.id,
      title: task.title,
      goalId: task.goalId,
      goalColor: task.goalColor,
    });
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="border-border bg-card animate-in fade-in slide-in-from-top-2 fixed top-16 right-4 z-50 w-72 overflow-hidden rounded-2xl border shadow-xl duration-200">
        <div className="border-border border-b px-4 py-3">
          <p className="text-sm font-bold">タスクを選んで開始</p>
        </div>
        <div className="max-h-64 overflow-y-auto">
          {isLoading ? (
            <p className="text-muted-foreground px-4 py-6 text-center text-xs">読み込み中...</p>
          ) : tasks.length === 0 ? (
            <p className="text-muted-foreground px-4 py-6 text-center text-xs">
              今日のタスクがありません。
              <br />
              ダッシュボードからタスクを追加してください。
            </p>
          ) : (
            <div className="flex flex-col py-1">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleSelect(task)}
                  className="hover:bg-muted/50 flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                >
                  {task.goalColor && (
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: task.goalColor }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm leading-snug font-medium">{task.title}</p>
                    {task.goalName && (
                      <p className="text-muted-foreground truncate text-[11px]">{task.goalName}</p>
                    )}
                  </div>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    stroke="none"
                    className="text-muted-foreground shrink-0"
                  >
                    <polygon points="6 3 20 12 6 21 6 3" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function PomodoroTimer() {
  const { state } = usePomodoro();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showTaskSelector, setShowTaskSelector] = useState(false);

  if (state.status === "idle") {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowTaskSelector(!showTaskSelector)}
          className="border-border hover:bg-muted/50 flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-sm font-bold transition-colors"
        >
          <span>🍅</span>
          <span>開始</span>
        </button>
        {showTaskSelector && <TaskSelectorPanel onClose={() => setShowTaskSelector(false)} />}
      </div>
    );
  }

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

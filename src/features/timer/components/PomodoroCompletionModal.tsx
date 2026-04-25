"use client";

import { useEffect, useRef } from "react";

import { usePomodoro } from "../hooks/usePomodoro";

const AUTO_CLOSE_SECONDS = 60;

type FocusLevel = "high" | "medium" | "low";

const focusOptions: { value: FocusLevel; emoji: string; label: string; description: string }[] = [
  { value: "high", emoji: "🔥", label: "高集中", description: "とても集中できた" },
  { value: "medium", emoji: "👍", label: "普通", description: "まあまあ集中できた" },
  { value: "low", emoji: "😴", label: "低集中", description: "集中できなかった" },
];

export function PomodoroCompletionModal() {
  const { state, showCompletionModal, completeSession, dismissCompletionModal } = usePomodoro();
  const countdownRef = useRef(AUTO_CLOSE_SECONDS);
  const displayRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!showCompletionModal) {
      countdownRef.current = AUTO_CLOSE_SECONDS;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    countdownRef.current = AUTO_CLOSE_SECONDS;
    if (displayRef.current) {
      displayRef.current.textContent = `${AUTO_CLOSE_SECONDS}`;
    }

    timerRef.current = setInterval(() => {
      countdownRef.current -= 1;
      if (displayRef.current) {
        displayRef.current.textContent = `${countdownRef.current}`;
      }
      if (countdownRef.current <= 0) {
        completeSession("medium");
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [showCompletionModal, completeSession]);

  if (!showCompletionModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="animate-in fade-in absolute inset-0 bg-black/50 backdrop-blur-sm duration-200"
        onClick={dismissCompletionModal}
      />

      {/* Card */}
      <div className="animate-in fade-in zoom-in-95 relative w-[calc(100vw-2rem)] max-w-sm duration-300 sm:w-sm">
        {/* Primary accent header */}
        <div className="from-primary to-primary/80 rounded-t-2xl bg-gradient-to-r px-6 py-6 text-center text-white">
          <span className="mb-2 inline-block text-5xl">🎉</span>
          <h2 className="text-xl font-bold drop-shadow-sm">ポモドーロ完了!</h2>
          <p className="mt-1 text-sm text-white/80">{state.taskTitle}</p>
          <div className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            🍅 セッション {state.sessionCount + 1} 完了
          </div>
        </div>

        {/* Focus level selection */}
        <div className="bg-card rounded-b-2xl px-6 py-6">
          <p className="text-foreground mb-4 text-center text-sm font-bold">
            集中度を評価してください
          </p>
          <div className="flex gap-3">
            {focusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => completeSession(option.value)}
                className="border-border hover:border-primary hover:bg-primary/5 hover:shadow-primary/10 group flex flex-1 flex-col items-center gap-2 rounded-2xl border-2 px-2 py-4 transition-all hover:shadow-md"
              >
                <span className="text-3xl transition-transform group-hover:scale-110">
                  {option.emoji}
                </span>
                <span className="text-foreground text-sm font-bold">{option.label}</span>
                <span className="text-muted-foreground text-[10px] leading-tight">
                  {option.description}
                </span>
              </button>
            ))}
          </div>

          {/* Auto-close countdown */}
          <p className="text-muted-foreground mt-4 text-center text-xs">
            <span ref={displayRef}>{AUTO_CLOSE_SECONDS}</span>秒後に「普通」で自動記録されます
          </p>
        </div>
      </div>
    </div>
  );
}

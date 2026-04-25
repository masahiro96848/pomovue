"use client";

import { useEffect, useRef } from "react";

import { Modal } from "@components/ui/Modal";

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

  const handleSelect = (level: FocusLevel) => {
    completeSession(level);
  };

  return (
    <Modal open={showCompletionModal} onClose={dismissCompletionModal} title="" size="sm">
      <div className="flex flex-col items-center gap-5 py-2">
        {/* Celebration */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-4xl">🎉</span>
          <h2 className="text-foreground text-lg font-bold">ポモドーロ完了!</h2>
          <p className="text-muted-foreground text-sm">
            <span className="text-foreground font-semibold">{state.taskTitle}</span>{" "}
            の作業お疲れさまでした
          </p>
        </div>

        {/* Session count */}
        <div className="bg-primary/10 flex items-center gap-2 rounded-full px-4 py-1.5">
          <span className="text-sm">🍅</span>
          <span className="text-primary text-sm font-bold">
            セッション {state.sessionCount + 1} 完了
          </span>
        </div>

        {/* Focus level selection */}
        <div className="w-full">
          <p className="text-foreground mb-3 text-center text-sm font-semibold">
            集中度はどうでしたか？
          </p>
          <div className="flex gap-2">
            {focusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleSelect(option.value)}
                className="border-border hover:border-primary/40 hover:bg-primary/5 flex flex-1 flex-col items-center gap-1.5 rounded-xl border px-3 py-3 transition-all"
              >
                <span className="text-2xl">{option.emoji}</span>
                <span className="text-foreground text-xs font-semibold">{option.label}</span>
                <span className="text-muted-foreground text-[10px]">{option.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Auto-close notice */}
        <p className="text-muted-foreground text-xs">
          <span ref={displayRef}>{AUTO_CLOSE_SECONDS}</span>秒後に「普通」で自動記録
        </p>
      </div>
    </Modal>
  );
}

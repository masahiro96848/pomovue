"use client";

import { useEffect, useRef } from "react";

import { Button } from "@components/ui/Button";
import { Modal } from "@components/ui/Modal";

import { usePomodoro } from "../hooks/usePomodoro";

const AUTO_CLOSE_SECONDS = 60;

type FocusLevel = "high" | "medium" | "low";

const focusOptions: { value: FocusLevel; label: string }[] = [
  { value: "high", label: "高集中" },
  { value: "medium", label: "普通" },
  { value: "low", label: "低集中" },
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
    <Modal
      open={showCompletionModal}
      onClose={dismissCompletionModal}
      title="ポモドーロ完了!"
      size="sm"
    >
      <div className="flex flex-col items-center gap-4">
        <p className="text-muted-foreground text-sm">
          <span className="text-foreground font-medium">{state.taskTitle}</span>{" "}
          の作業セッションが完了しました
        </p>

        <div className="w-full">
          <p className="text-foreground mb-2 text-center text-sm font-medium">
            集中度を選択してください
          </p>
          <div className="flex gap-2">
            {focusOptions.map((option) => (
              <Button
                key={option.value}
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => handleSelect(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        <p className="text-muted-foreground text-xs">
          <span ref={displayRef}>{AUTO_CLOSE_SECONDS}</span>秒後に自動的に「普通」で記録されます
        </p>
      </div>
    </Modal>
  );
}

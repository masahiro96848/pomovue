import confetti from "canvas-confetti";
import { useEffect, useRef, useState } from "react";

import { BREAK_TIPS } from "../constants/break-tips";
import { usePomodoro } from "../hooks/usePomodoro";

import type { components } from "@external/api-client/generated/types";

type FocusLevel = components["schemas"]["FocusLevel"];

const AUTO_CLOSE_SECONDS = 60;

const focusOptions: { value: FocusLevel; emoji: string; label: string; description: string }[] = [
  { value: "high", emoji: "🔥", label: "高集中", description: "とても集中できた" },
  { value: "medium", emoji: "👍", label: "普通", description: "まあまあ集中できた" },
  { value: "low", emoji: "😴", label: "低集中", description: "集中できなかった" },
];

export const PomodoroCompletionModal = () => {
  const { showCompletionModal } = usePomodoro();
  if (!showCompletionModal) return null;
  return <CompletionModalContent />;
};

const CompletionModalContent = () => {
  const {
    state,
    isLiveCompletion,
    autoRecordedEntryId,
    updateFocusLevel,
    startBreak,
    dismissCompletionModal,
    todayPomodoroCount,
  } = usePomodoro();
  const [step, setStep] = useState<"focus" | "next">("focus");
  const countdownRef = useRef(AUTO_CLOSE_SECONDS);
  const displayRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const confettiFiredRef = useRef(false);
  // autoRecord 後に state がリセットされるため、マウント時のタスク名を保持
  const [taskTitle] = useState<string>(state.taskTitle);

  const handleSelectFocus = (focusLevel: FocusLevel): void => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    // 自動記録済みの TimeEntry に集中度を PATCH
    // Recovery 経由の場合は Ref が null なので autoRecordedEntryId を渡す
    updateFocusLevel(focusLevel, autoRecordedEntryId);
    setStep("next");
  };

  const handleStartBreak = (): void => {
    dismissCompletionModal();
    startBreak();
  };

  const handleClose = (): void => {
    dismissCompletionModal();
  };

  useEffect(() => {
    // ブレイクチップを初回のみ設定
    if (!confettiFiredRef.current) {
      confettiFiredRef.current = true;
      if (tipRef.current) {
        tipRef.current.textContent =
          BREAK_TIPS[Math.floor(Math.random() * BREAK_TIPS.length)] ?? "";
      }
      // 紙吹雪はリアルタイム完了時のみ（復元・タブ同期では発火しない）
      if (isLiveCompletion) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    }

    // 集中度選択ステップのみカウントダウンを動かす
    if (step !== "focus") return;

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
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        // 自動記録済みなので集中度未入力のまま次のステップへ
        setStep("next");
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // 自動記録済みなので todayPomodoroCount はそのまま表示
  const displayCount = todayPomodoroCount;
  const streakCount = state.sessionCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop — 集中度選択を促すため、クリックで閉じない */}
      <div className="animate-in fade-in absolute inset-0 bg-black/50 backdrop-blur-sm duration-200" />

      {/* Card */}
      <div className="animate-in fade-in zoom-in-95 relative w-[calc(100vw-2rem)] max-w-sm duration-300 sm:w-sm">
        {/* Primary accent header */}
        <div className="from-primary to-primary/80 rounded-t-2xl bg-gradient-to-r px-6 py-6 text-center text-white">
          <span className="mb-2 inline-block text-5xl">🎉</span>
          <h2 className="text-xl font-bold drop-shadow-sm">ポモドーロ完了!</h2>
          <p className="mt-1 text-sm text-white/80">{taskTitle}</p>
          <div className="mx-auto mt-3 flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              🍅 今日 {displayCount} 個目!
            </span>
            {streakCount >= 2 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                🔥 {streakCount}連続!
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="bg-card rounded-b-2xl px-6 py-6">
          {step === "focus" ? (
            <>
              <p className="text-foreground mb-4 text-center text-sm font-bold">
                集中度を評価してください
              </p>
              <div className="flex gap-3">
                {focusOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelectFocus(option.value)}
                    className="border-border hover:border-primary hover:bg-primary/5 hover:shadow-primary/10 group flex flex-1 flex-col items-center gap-2 rounded-2xl border-2 px-2 py-4 transition-all hover:shadow-md"
                  >
                    <span className="text-3xl transition-transform group-hover:scale-110">
                      {option.emoji}
                    </span>
                    <span className="text-foreground text-sm font-bold">{option.label}</span>
                    <span className="text-muted-foreground text-xs leading-tight">
                      {option.description}
                    </span>
                  </button>
                ))}
              </div>

              {/* Auto-close countdown */}
              <p className="text-muted-foreground mt-4 text-center text-xs">
                <span ref={displayRef}>{AUTO_CLOSE_SECONDS}</span>
                秒後に自動で閉じます（記録は完了済み）
              </p>
            </>
          ) : (
            <>
              {/* Break tip */}
              <div className="bg-muted/50 mb-4 rounded-xl px-4 py-3 text-center">
                <p className="text-muted-foreground text-xs">
                  ☕ 次の休憩では…
                  <span ref={tipRef} />
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-muted-foreground hover:bg-muted flex-1 rounded-xl px-4 py-3 text-sm font-bold transition-colors"
                >
                  閉じる
                </button>
                <button
                  type="button"
                  onClick={handleStartBreak}
                  className="bg-primary hover:bg-primary/90 flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white transition-colors"
                >
                  休憩する
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import { useCallback, useState } from "react";
import { PiSpinner } from "react-icons/pi";

import { usePomodoro } from "../hooks/usePomodoro";

import type { components } from "@external/api-client/generated/types";

type FocusLevel = components["schemas"]["FocusLevel"];

type InterruptionReason = "external" | "self" | "meeting" | "other";

const reasonOptions: { value: InterruptionReason; label: string }[] = [
  { value: "external", label: "割り込み" },
  { value: "self", label: "自己中断" },
  { value: "meeting", label: "会議" },
  { value: "other", label: "その他" },
];

const focusOptions: { value: FocusLevel; emoji: string; label: string }[] = [
  { value: "high", emoji: "🔥", label: "高集中" },
  { value: "medium", emoji: "👍", label: "普通" },
  { value: "low", emoji: "😴", label: "低集中" },
];

const ToggleButton = ({
  defaultChecked,
  onChange,
}: {
  defaultChecked: boolean;
  onChange: (checked: boolean) => void;
}) => {
  const [checked, setChecked] = useState<boolean>(defaultChecked);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        const next = !checked;
        setChecked(next);
        onChange(next);
      }}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
        checked ? "bg-primary" : "bg-muted"
      }`}
    >
      <span
        className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm ring-0 transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
};

const InterruptionModalContent = () => {
  const { interruptedMinutes, confirmInterruption, dismissInterruptionModal } = usePomodoro();
  // 5分未満はデフォルトで記録しない
  const defaultSave = interruptedMinutes >= 5;

  const [saveEntry, setSaveEntry] = useState<boolean>(defaultSave);
  const [selectedReason, setSelectedReason] = useState<InterruptionReason | null>(null);
  const [selectedFocusLevel, setSelectedFocusLevel] = useState<FocusLevel>("low");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleConfirm = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await confirmInterruption(saveEntry, selectedReason, selectedFocusLevel);
    } finally {
      setIsSubmitting(false);
    }
  }, [confirmInterruption, saveEntry, selectedReason, selectedFocusLevel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="animate-in fade-in absolute inset-0 bg-black/50 backdrop-blur-sm duration-200"
        onClick={dismissInterruptionModal}
      />

      {/* Card */}
      <div className="animate-in fade-in zoom-in-95 relative flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl duration-300 sm:w-md">
        {/* Header */}
        <div className="bg-muted shrink-0 px-8 py-8 text-center">
          <span className="mb-3 inline-block text-5xl">⏹️</span>
          <h2 className="text-foreground text-xl font-bold">ポモドーロを中断しました</h2>
          <p className="text-muted-foreground mt-2 text-sm">{interruptedMinutes}分 作業しました</p>
        </div>

        {/* Body */}
        <div className="bg-card flex-1 overflow-y-auto px-8 py-8">
          {/* 記録するかのトグル */}
          <div className="mb-6 flex items-center justify-between">
            <span className="text-foreground text-sm font-medium">作業時間を記録する</span>
            <ToggleButton defaultChecked={defaultSave} onChange={setSaveEntry} />
          </div>

          {saveEntry && (
            <>
              {/* 集中度の選択 */}
              <div className="mb-6">
                <p className="text-foreground mb-3 text-sm font-medium">集中度</p>
                <div className="flex gap-3">
                  {focusOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSelectedFocusLevel(option.value)}
                      className={`flex flex-1 flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-4 text-sm font-medium transition-all ${
                        selectedFocusLevel === option.value
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-foreground hover:border-primary/50"
                      }`}
                    >
                      <span className="text-2xl">{option.emoji}</span>
                      <span>{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 中断理由の選択 */}
              <div className="mb-8">
                <p className="text-foreground mb-3 text-sm font-medium">
                  中断理由
                  <span className="text-muted-foreground ml-1.5 text-xs font-normal">（任意）</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {reasonOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setSelectedReason((prev) => (prev === option.value ? null : option.value))
                      }
                      className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                        selectedReason === option.value
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-foreground hover:border-primary/50"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* アクション */}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="bg-primary hover:bg-primary/90 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-bold text-white transition-colors disabled:pointer-events-none disabled:opacity-50"
          >
            {isSubmitting ? <PiSpinner className="size-5 animate-spin" /> : "終了"}
          </button>
        </div>
      </div>
    </div>
  );
};

// モーダル表示のたびに内部状態をリセットするためコンポーネントを分離
export const InterruptionModal = () => {
  const { showInterruptionModal } = usePomodoro();
  if (!showInterruptionModal) return null;
  return <InterruptionModalContent />;
};

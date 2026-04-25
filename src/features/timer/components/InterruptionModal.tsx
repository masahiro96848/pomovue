"use client";

import { useState } from "react";

import { usePomodoro } from "../hooks/usePomodoro";

type InterruptionReason = "external" | "self" | "meeting" | "other";

const reasonOptions: { value: InterruptionReason; label: string }[] = [
  { value: "external", label: "割り込み" },
  { value: "self", label: "自己中断" },
  { value: "meeting", label: "会議" },
  { value: "other", label: "その他" },
];

export function InterruptionModal() {
  const {
    showInterruptionModal,
    interruptedMinutes,
    confirmInterruption,
    dismissInterruptionModal,
  } = usePomodoro();
  const [saveEntry, setSaveEntry] = useState(true);
  const [selectedReason, setSelectedReason] = useState<InterruptionReason | null>(null);

  // 5分未満はデフォルトで記録しない
  const defaultSave = interruptedMinutes >= 5;

  // モーダルが開くたびにデフォルト値をセット
  if (!showInterruptionModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="animate-in fade-in absolute inset-0 bg-black/50 backdrop-blur-sm duration-200"
        onClick={dismissInterruptionModal}
      />

      {/* Card */}
      <div className="animate-in fade-in zoom-in-95 relative w-[calc(100vw-2rem)] max-w-sm duration-300 sm:w-sm">
        {/* Header */}
        <div className="bg-muted rounded-t-2xl px-6 py-6 text-center">
          <span className="mb-2 inline-block text-4xl">⏹️</span>
          <h2 className="text-foreground text-xl font-bold">ポモドーロを中断しました</h2>
          <p className="text-muted-foreground mt-1 text-sm">{interruptedMinutes}分 作業しました</p>
        </div>

        {/* Body */}
        <div className="bg-card rounded-b-2xl px-6 py-6">
          {/* 記録するかのトグル */}
          <div className="mb-4 flex items-center justify-between">
            <span className="text-foreground text-sm font-medium">作業時間を記録する</span>
            <ToggleButton defaultChecked={defaultSave} onChange={setSaveEntry} />
          </div>

          {/* 中断理由の選択 */}
          {saveEntry && (
            <div className="mb-5">
              <p className="text-foreground mb-3 text-sm font-medium">中断理由</p>
              <div className="grid grid-cols-2 gap-2">
                {reasonOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSelectedReason(option.value)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-sm font-medium transition-all ${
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
          )}

          {/* アクション */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                confirmInterruption(false, null);
                setSaveEntry(defaultSave);
                setSelectedReason(null);
              }}
              className="text-muted-foreground hover:bg-muted flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors"
            >
              記録しない
            </button>
            <button
              type="button"
              onClick={() => {
                confirmInterruption(saveEntry, selectedReason);
                setSaveEntry(defaultSave);
                setSelectedReason(null);
              }}
              className="bg-primary hover:bg-primary/90 flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-colors"
            >
              {saveEntry ? "記録して終了" : "終了"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleButton({
  defaultChecked,
  onChange,
}: {
  defaultChecked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const [checked, setChecked] = useState(defaultChecked);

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
}

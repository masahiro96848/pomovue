"use client";

import { useState } from "react";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

import type { DurationKey, UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { DURATION_OPTIONS } from "../../../constants/durations";
import { GOAL_PRESETS, type GoalPreset } from "../../../constants/goal-presets";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  usagePurpose: UsagePurposeKey | null;
  initialGoal: GoalPreset | null;
  initialDuration: DurationKey | null;
  onNext: (goal: GoalPreset, duration: DurationKey) => void;
  onSkip: () => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

const DEFAULT_DURATION: DurationKey = "3m";

export const Step3Goal = ({
  usagePurpose,
  initialGoal,
  initialDuration,
  onNext,
  onSkip,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
}: Props) => {
  // usagePurpose 未指定（Step 2 スキップ）の場合は学習カテゴリを既定で表示
  const presets = GOAL_PRESETS[usagePurpose ?? "study"];
  const [selectedGoal, setSelectedGoal] = useState<GoalPreset | null>(initialGoal);
  const [selectedDuration, setSelectedDuration] = useState<DurationKey>(
    initialDuration ?? DEFAULT_DURATION,
  );

  const handleNext = () => {
    if (selectedGoal) onNext(selectedGoal, selectedDuration);
  };

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.GOAL}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      footer={
        <>
          <Button variant="ghost" onClick={onSkip}>
            スキップ
          </Button>
          <Button onClick={handleNext} disabled={!selectedGoal}>
            次へ
          </Button>
        </>
      }
    >
      <h2 className="text-base font-bold">最初の目標を選びましょう</h2>
      <p className="mt-1 text-xs text-stone-500">後から自由に編集・追加できます</p>

      <div className="mt-4 space-y-2">
        {presets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => setSelectedGoal(preset)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border p-3 text-sm transition",
              selectedGoal?.name === preset.name
                ? "border-primary bg-primary/5 font-semibold"
                : "hover:border-primary/50 border-stone-200",
            )}
          >
            <span className="text-base">{preset.emoji}</span>
            <span>{preset.name}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        <p className="text-xs text-stone-500">いつまでに？</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedDuration(opt.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition",
                selectedDuration === opt.key
                  ? "border-primary bg-primary/5 text-primary font-semibold"
                  : "hover:border-primary/50 border-stone-200",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </WizardCard>
  );
};

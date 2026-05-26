"use client";

import { useState } from "react";

import { cn } from "@shared/lib/utils";

import type { DurationKey, UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { DURATION_OPTIONS } from "../../../constants/durations";
import { GOAL_PRESETS, type GoalPreset } from "../../../constants/goal-presets";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { SkipNextActions } from "../shared/SkipNextActions";
import { StepHeading } from "../shared/StepHeading";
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

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.GOAL}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      footer={
        <SkipNextActions
          onSkip={onSkip}
          onNext={() => selectedGoal && onNext(selectedGoal, selectedDuration)}
          isNextDisabled={!selectedGoal}
        />
      }
    >
      <StepHeading title="最初の目標を選びましょう" subtitle="後から自由に編集・追加できます" />

      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {presets.map((preset) => (
          <OptionCard
            key={preset.name}
            selected={selectedGoal?.name === preset.name}
            emoji={preset.emoji}
            onClick={() => setSelectedGoal(preset)}
          >
            {preset.name}
          </OptionCard>
        ))}
      </div>

      <div className="mt-7">
        <p className="text-muted-foreground text-xs font-semibold tracking-[0.18em] uppercase">
          いつまでに？
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedDuration(opt.key)}
              className={cn(
                "rounded-full border-2 px-4 py-2 text-sm font-medium transition active:scale-95",
                selectedDuration === opt.key
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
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

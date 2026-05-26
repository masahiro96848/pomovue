"use client";

import { useState } from "react";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

import { WEEKLY_GOAL_PRESETS } from "../../../constants/weekly-goals";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  initialWeeklyGoal: number | null;
  onNext: (weeklyPomodoroGoal: number) => void;
  onSkip: () => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

export const Step4WeeklyGoal = ({
  initialWeeklyGoal,
  onNext,
  onSkip,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
}: Props) => {
  const [selectedValue, setSelectedValue] = useState<number | null>(initialWeeklyGoal);

  const handleNext = () => {
    if (selectedValue !== null) onNext(selectedValue);
  };

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.WEEKLY_GOAL}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      footer={
        <>
          <Button variant="ghost" onClick={onSkip}>
            スキップ
          </Button>
          <Button onClick={handleNext} disabled={selectedValue === null}>
            次へ
          </Button>
        </>
      }
    >
      <h2 className="text-base font-bold">1 週間の集中時間目標は？</h2>
      <p className="mt-1 text-xs text-stone-500">後から変更できます</p>

      <div className="mt-4 space-y-2">
        {WEEKLY_GOAL_PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => setSelectedValue(preset.value)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border p-3 text-sm transition",
              selectedValue === preset.value
                ? "border-primary bg-primary/5 font-semibold"
                : "hover:border-primary/50 border-stone-200",
            )}
          >
            <span className="text-base">{preset.emoji}</span>
            <div className="flex-1 text-left">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {preset.label}
                {preset.isRecommended && (
                  <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[10px] font-bold">
                    推奨
                  </span>
                )}
              </div>
              <div className="text-xs text-stone-500">{preset.description}</div>
            </div>
          </button>
        ))}
      </div>
    </WizardCard>
  );
};

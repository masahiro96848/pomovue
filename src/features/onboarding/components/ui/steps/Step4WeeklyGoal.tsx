"use client";

import { useState } from "react";

import { WEEKLY_GOAL_PRESETS } from "../../../constants/weekly-goals";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { SkipNextActions } from "../shared/SkipNextActions";
import { StepHeading } from "../shared/StepHeading";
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

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.WEEKLY_GOAL}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      footer={
        <SkipNextActions
          onSkip={onSkip}
          onNext={() => selectedValue !== null && onNext(selectedValue)}
          isNextDisabled={selectedValue === null}
        />
      }
    >
      <StepHeading title="1 週間の集中時間目標は？" subtitle="後から変更できます" />

      <div className="mt-7 space-y-3">
        {WEEKLY_GOAL_PRESETS.map((preset) => (
          <OptionCard
            key={preset.value}
            selected={selectedValue === preset.value}
            emoji={preset.emoji}
            onClick={() => setSelectedValue(preset.value)}
          >
            <div className="flex items-center gap-2 text-base font-semibold sm:text-lg">
              {preset.label}
              {preset.isRecommended && (
                <span className="bg-primary/20 text-primary rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider">
                  推奨
                </span>
              )}
            </div>
            <div className="text-muted-foreground mt-0.5 text-sm">{preset.description}</div>
          </OptionCard>
        ))}
      </div>
    </WizardCard>
  );
};

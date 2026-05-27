"use client";

import { Button } from "@shared/components/ui/Button";

import { WEEKLY_GOAL_PRESETS } from "../../../constants/weekly-goals";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  onSelect: (weeklyPomodoroGoal: number) => void;
  onSkip: () => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

export const Step4WeeklyGoal = ({
  onSelect,
  onSkip,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
}: Props) => (
  <WizardCard
    currentStep={ONBOARDING_STEP.WEEKLY_GOAL}
    totalSteps={TOTAL_ONBOARDING_STEPS}
    onBack={onBack}
    onGlobalSkip={onGlobalSkip}
    isGlobalSkipping={isGlobalSkipping}
    footer={
      <Button variant="ghost" onClick={onSkip}>
        スキップ
      </Button>
    }
  >
    <StepHeading title="1 週間の集中時間目標は？" subtitle="後から変更できます" />

    <div className="mt-7 space-y-3">
      {WEEKLY_GOAL_PRESETS.map((preset) => (
        <OptionCard
          key={preset.value}
          selected={false}
          emoji={preset.emoji}
          onClick={() => onSelect(preset.value)}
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

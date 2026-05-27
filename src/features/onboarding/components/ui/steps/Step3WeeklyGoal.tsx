"use client";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import type { GoalPreset } from "../../../constants/goal-presets";
import { WEEKLY_GOAL_PRESETS } from "../../../constants/weekly-goals";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { SelectionBadges } from "../shared/SelectionBadges";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  usagePurpose: UsagePurposeKey | null;
  selectedGoal: GoalPreset | null;
  onSelect: (weeklyPomodoroGoal: number) => void;
  onBack: () => void;
};

export const Step3WeeklyGoal = ({ usagePurpose, selectedGoal, onSelect, onBack }: Props) => (
  <WizardCard
    currentStep={ONBOARDING_STEP.WEEKLY_GOAL}
    totalSteps={TOTAL_ONBOARDING_STEPS}
    onBack={onBack}
  >
    <SelectionBadges usagePurpose={usagePurpose} goal={selectedGoal} />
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

"use client";

import { Button } from "@shared/components/ui/Button";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { GOAL_PRESETS, type GoalPreset } from "../../../constants/goal-presets";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  usagePurpose: UsagePurposeKey | null;
  onSelect: (goal: GoalPreset) => void;
  onSkip: () => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

export const Step3Goal = ({
  usagePurpose,
  onSelect,
  onSkip,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
}: Props) => {
  // usagePurpose 未指定（Step 2 スキップ）の場合は学習カテゴリを既定で表示
  const presets = GOAL_PRESETS[usagePurpose ?? "study"];

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.GOAL}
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
      <StepHeading title="最初の目標を選びましょう" subtitle="後から自由に編集・追加できます" />

      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {presets.map((preset) => (
          <OptionCard
            key={preset.name}
            selected={false}
            emoji={preset.emoji}
            onClick={() => onSelect(preset)}
          >
            {preset.name}
          </OptionCard>
        ))}
      </div>
    </WizardCard>
  );
};

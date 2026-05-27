"use client";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { GOAL_PRESETS, type GoalPreset } from "../../../constants/goal-presets";
import { USAGE_PURPOSE_OPTIONS } from "../../../constants/usage-purpose";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  usagePurpose: UsagePurposeKey | null;
  onSelect: (goal: GoalPreset) => void;
  onBack: () => void;
};

export const Step3Goal = ({ usagePurpose, onSelect, onBack }: Props) => {
  // usagePurpose 未指定の場合は学習カテゴリを既定で表示
  const purposeKey = usagePurpose ?? "study";
  const presets = GOAL_PRESETS[purposeKey];
  const purposeOption = USAGE_PURPOSE_OPTIONS.find((o) => o.key === purposeKey);

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.GOAL}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
    >
      {purposeOption && (
        <div className="bg-primary/10 text-primary mb-5 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
          <span className="text-base">{purposeOption.emoji}</span>
          <span>{purposeOption.label}</span>
        </div>
      )}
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

"use client";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { USAGE_PURPOSE_OPTIONS } from "../../../constants/usage-purpose";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  onSelect: (usagePurpose: UsagePurposeKey) => void;
  onBack: () => void;
};

export const Step1Purpose = ({ onSelect, onBack }: Props) => (
  <WizardCard
    currentStep={ONBOARDING_STEP.PURPOSE}
    totalSteps={TOTAL_ONBOARDING_STEPS}
    onBack={onBack}
  >
    <StepHeading
      title="どんなジャンルに時間を使いたいですか？"
      subtitle="迷ったら、いま一番気になるものを選んでみてください"
    />

    <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {USAGE_PURPOSE_OPTIONS.map((opt) => (
        <OptionCard
          key={opt.key}
          selected={false}
          emoji={opt.emoji}
          onClick={() => onSelect(opt.key)}
        >
          {opt.label}
        </OptionCard>
      ))}
    </div>
  </WizardCard>
);

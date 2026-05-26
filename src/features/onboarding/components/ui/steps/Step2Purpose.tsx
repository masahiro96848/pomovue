"use client";

import { useState } from "react";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { USAGE_PURPOSE_OPTIONS } from "../../../constants/usage-purpose";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { SkipNextActions } from "../shared/SkipNextActions";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  initialUsagePurpose: UsagePurposeKey | null;
  onNext: (usagePurpose: UsagePurposeKey) => void;
  onSkip: () => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

export const Step2Purpose = ({
  initialUsagePurpose,
  onNext,
  onSkip,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
}: Props) => {
  const [selectedKey, setSelectedKey] = useState<UsagePurposeKey | null>(initialUsagePurpose);

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.PURPOSE}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      footer={
        <SkipNextActions
          onSkip={onSkip}
          onNext={() => selectedKey && onNext(selectedKey)}
          isNextDisabled={!selectedKey}
        />
      }
    >
      <StepHeading
        title="どんなテーマで集中したい？"
        subtitle="複数あれば一番大きいものを選んでください"
      />

      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {USAGE_PURPOSE_OPTIONS.map((opt) => (
          <OptionCard
            key={opt.key}
            selected={selectedKey === opt.key}
            emoji={opt.emoji}
            onClick={() => setSelectedKey(opt.key)}
          >
            {opt.label}
          </OptionCard>
        ))}
      </div>
    </WizardCard>
  );
};

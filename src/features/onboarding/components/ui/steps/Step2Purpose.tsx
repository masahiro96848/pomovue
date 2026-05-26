"use client";

import { useState } from "react";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { USAGE_PURPOSE_OPTIONS } from "../../../constants/usage-purpose";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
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

  const handleNext = () => {
    if (selectedKey) onNext(selectedKey);
  };

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.PURPOSE}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      footer={
        <>
          <Button variant="ghost" onClick={onSkip}>
            スキップ
          </Button>
          <Button onClick={handleNext} disabled={!selectedKey}>
            次へ
          </Button>
        </>
      }
    >
      <h2 className="text-base font-bold">どんなテーマで集中したい？</h2>
      <p className="mt-1 text-xs text-stone-500">複数あれば一番大きいものを選んでください</p>

      <div className="mt-4 space-y-2">
        {USAGE_PURPOSE_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setSelectedKey(opt.key)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border p-3 text-sm transition",
              selectedKey === opt.key
                ? "border-primary bg-primary/5 font-semibold"
                : "hover:border-primary/50 border-stone-200",
            )}
          >
            <span className="text-base">{opt.emoji}</span>
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    </WizardCard>
  );
};

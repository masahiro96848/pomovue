"use client";

import { Button } from "@shared/components/ui/Button";

import { WizardCard } from "../ui/shared/WizardCard";
import { Step1Welcome } from "../ui/steps/Step1Welcome";

import type { OnboardingState, OnboardingStep } from "./OnboardingContainer";

type Props = {
  state: OnboardingState;
  isSubmitting: boolean;
  onAdvance: (updates?: Partial<Omit<OnboardingState, "step">>) => void;
  onGlobalSkip: () => void;
  onComplete: () => void;
};

const TOTAL_STEPS = 5;

export const OnboardingPresenter = ({
  state,
  isSubmitting,
  onAdvance,
  onGlobalSkip,
  onComplete,
}: Props) => {
  if (state.step === 1) {
    return (
      <Step1Welcome
        onStart={() => onAdvance()}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
      />
    );
  }

  // Step 2〜5 と complete は 5b で各専用コンポーネントに差し替え予定。
  // 5a の時点ではフロー遷移を確認できる仮 UI。
  return (
    <PlaceholderStep
      step={state.step}
      isSubmitting={isSubmitting}
      onAdvance={() => onAdvance()}
      onGlobalSkip={onGlobalSkip}
      onComplete={onComplete}
    />
  );
};

type PlaceholderProps = {
  step: Exclude<OnboardingStep, 1>;
  isSubmitting: boolean;
  onAdvance: () => void;
  onGlobalSkip: () => void;
  onComplete: () => void;
};

const PlaceholderStep = ({
  step,
  isSubmitting,
  onAdvance,
  onGlobalSkip,
  onComplete,
}: PlaceholderProps) => {
  if (step === "complete") {
    return (
      <WizardCard
        currentStep={TOTAL_STEPS}
        totalSteps={TOTAL_STEPS}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
        footer={
          <Button
            onClick={onComplete}
            isLoading={isSubmitting}
            disabled={isSubmitting}
            className="w-full"
          >
            ダッシュボードへ
          </Button>
        }
      >
        <div className="text-center">
          <p className="text-lg font-bold">完了画面（5b で実装予定）</p>
          <p className="mt-2 text-sm text-stone-500">
            設定済みのゴールと目標がここに表示されます。
          </p>
        </div>
      </WizardCard>
    );
  }

  return (
    <WizardCard
      currentStep={step}
      totalSteps={TOTAL_STEPS}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isSubmitting}
      footer={
        <Button onClick={onAdvance} disabled={isSubmitting}>
          次へ
        </Button>
      }
    >
      <div className="text-center">
        <p className="text-lg font-bold">Step {step}（5b で実装予定）</p>
        <p className="mt-2 text-sm text-stone-500">仮 UI: 「次へ」で進めます。</p>
      </div>
    </WizardCard>
  );
};

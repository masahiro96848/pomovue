"use client";

import { ONBOARDING_STEP } from "../../constants/wizard-steps";
import { StepTransition } from "../ui/shared/StepTransition";
import { CompletionScreen } from "../ui/steps/CompletionScreen";
import { Step1Purpose } from "../ui/steps/Step1Purpose";
import { Step2Goal } from "../ui/steps/Step2Goal";
import { Step3WeeklyGoal } from "../ui/steps/Step3WeeklyGoal";
import { Step4Notification } from "../ui/steps/Step4Notification";
import { WelcomeStep } from "../ui/steps/WelcomeStep";

import type { OnboardingState, StepDirection } from "./OnboardingContainer";

type Props = {
  state: OnboardingState;
  direction: StepDirection;
  isSubmitting: boolean;
  onAdvance: (updates?: Partial<Omit<OnboardingState, "step">>) => void;
  onBack: () => void;
  onComplete: () => void;
};

const renderStep = (
  state: OnboardingState,
  isSubmitting: boolean,
  onAdvance: Props["onAdvance"],
  onBack: () => void,
  onComplete: () => void,
) => {
  if (state.step === ONBOARDING_STEP.WELCOME) {
    return <WelcomeStep onStart={() => onAdvance()} />;
  }
  if (state.step === ONBOARDING_STEP.PURPOSE) {
    return (
      <Step1Purpose onSelect={(usagePurpose) => onAdvance({ usagePurpose })} onBack={onBack} />
    );
  }
  if (state.step === ONBOARDING_STEP.GOAL) {
    return (
      <Step2Goal
        usagePurpose={state.usagePurpose}
        initialGoal={state.selectedGoal}
        onSelect={(selectedGoal) => onAdvance({ selectedGoal })}
        onBack={onBack}
      />
    );
  }
  if (state.step === ONBOARDING_STEP.WEEKLY_GOAL) {
    return (
      <Step3WeeklyGoal
        usagePurpose={state.usagePurpose}
        selectedGoal={state.selectedGoal}
        onSelect={(weeklyPomodoroGoal) => onAdvance({ weeklyPomodoroGoal })}
        onBack={onBack}
      />
    );
  }
  if (state.step === ONBOARDING_STEP.NOTIFICATION) {
    return (
      <Step4Notification
        onNext={(enableNotification) => onAdvance({ enableNotification })}
        onBack={onBack}
      />
    );
  }
  return (
    <CompletionScreen
      state={state}
      onComplete={onComplete}
      onBack={onBack}
      isSubmitting={isSubmitting}
    />
  );
};

export const OnboardingPresenter = ({
  state,
  direction,
  isSubmitting,
  onAdvance,
  onBack,
  onComplete,
}: Props) => (
  <div className="bg-background relative flex min-h-dvh flex-col items-center justify-center px-4 py-8 sm:py-12">
    {/* 背景の暖色グラデーション */}
    <div
      aria-hidden
      className="from-primary/10 via-background to-primary/8 pointer-events-none absolute inset-0 bg-gradient-to-br"
    />

    {/* カード本体（key で step 切替時に StepTransition が再マウント → アニメーション再生）*/}
    <div className="relative w-full max-w-md sm:max-w-lg md:max-w-2xl">
      <StepTransition key={String(state.step)} direction={direction}>
        {renderStep(state, isSubmitting, onAdvance, onBack, onComplete)}
      </StepTransition>
    </div>
  </div>
);

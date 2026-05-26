"use client";

import { BrandLogo } from "@shared/components/shared/BrandLogo";

import { ONBOARDING_STEP } from "../../constants/wizard-steps";
import { StepTransition } from "../ui/shared/StepTransition";
import { CompletionScreen } from "../ui/steps/CompletionScreen";
import { Step1Welcome } from "../ui/steps/Step1Welcome";
import { Step2Purpose } from "../ui/steps/Step2Purpose";
import { Step3Goal } from "../ui/steps/Step3Goal";
import { Step4WeeklyGoal } from "../ui/steps/Step4WeeklyGoal";
import { Step5Notification } from "../ui/steps/Step5Notification";

import type { OnboardingState, StepDirection } from "./OnboardingContainer";

type Props = {
  state: OnboardingState;
  direction: StepDirection;
  isSubmitting: boolean;
  onAdvance: (updates?: Partial<Omit<OnboardingState, "step">>) => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  onComplete: () => void;
};

const renderStep = (
  state: OnboardingState,
  isSubmitting: boolean,
  onAdvance: Props["onAdvance"],
  onBack: () => void,
  onGlobalSkip: () => void,
  onComplete: () => void,
) => {
  if (state.step === ONBOARDING_STEP.WELCOME) {
    return <Step1Welcome onStart={() => onAdvance()} />;
  }
  if (state.step === ONBOARDING_STEP.PURPOSE) {
    return (
      <Step2Purpose
        initialUsagePurpose={state.usagePurpose}
        onNext={(usagePurpose) => onAdvance({ usagePurpose })}
        onSkip={() => onAdvance()}
        onBack={onBack}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
      />
    );
  }
  if (state.step === ONBOARDING_STEP.GOAL) {
    return (
      <Step3Goal
        usagePurpose={state.usagePurpose}
        initialGoal={state.selectedGoal}
        initialDuration={state.duration}
        onNext={(selectedGoal, duration) => onAdvance({ selectedGoal, duration })}
        onSkip={() => onAdvance()}
        onBack={onBack}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
      />
    );
  }
  if (state.step === ONBOARDING_STEP.WEEKLY_GOAL) {
    return (
      <Step4WeeklyGoal
        initialWeeklyGoal={state.weeklyPomodoroGoal}
        onNext={(weeklyPomodoroGoal) => onAdvance({ weeklyPomodoroGoal })}
        onSkip={() => onAdvance()}
        onBack={onBack}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
      />
    );
  }
  if (state.step === ONBOARDING_STEP.NOTIFICATION) {
    return (
      <Step5Notification
        onNext={(enableNotification) => onAdvance({ enableNotification })}
        onBack={onBack}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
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
  onGlobalSkip,
  onComplete,
}: Props) => (
  <div className="bg-background relative flex min-h-dvh flex-col items-center px-4 py-8 sm:py-12">
    {/* 背景の暖色グラデーション */}
    <div
      aria-hidden
      className="from-primary/10 via-background to-primary/8 pointer-events-none absolute inset-0 bg-gradient-to-br"
    />

    {/* ブランドロゴ */}
    <div className="relative mb-8 sm:mb-10">
      <BrandLogo size="md" />
    </div>

    {/* カード本体（key で step 切替時に StepTransition が再マウント → アニメーション再生）*/}
    <div className="relative w-full max-w-md sm:max-w-lg md:max-w-2xl">
      <StepTransition key={String(state.step)} direction={direction}>
        {renderStep(state, isSubmitting, onAdvance, onBack, onGlobalSkip, onComplete)}
      </StepTransition>
    </div>
  </div>
);

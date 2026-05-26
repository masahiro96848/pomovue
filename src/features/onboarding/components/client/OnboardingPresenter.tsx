"use client";

import { ONBOARDING_STEP } from "../../constants/wizard-steps";
import { CompletionScreen } from "../ui/steps/CompletionScreen";
import { Step1Welcome } from "../ui/steps/Step1Welcome";
import { Step2Purpose } from "../ui/steps/Step2Purpose";
import { Step3Goal } from "../ui/steps/Step3Goal";
import { Step4WeeklyGoal } from "../ui/steps/Step4WeeklyGoal";
import { Step5Notification } from "../ui/steps/Step5Notification";

import type { OnboardingState } from "./OnboardingContainer";

type Props = {
  state: OnboardingState;
  isSubmitting: boolean;
  onAdvance: (updates?: Partial<Omit<OnboardingState, "step">>) => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  onComplete: () => void;
};

export const OnboardingPresenter = ({
  state,
  isSubmitting,
  onAdvance,
  onBack,
  onGlobalSkip,
  onComplete,
}: Props) => {
  if (state.step === ONBOARDING_STEP.WELCOME) {
    return (
      <Step1Welcome
        onStart={() => onAdvance()}
        onGlobalSkip={onGlobalSkip}
        isGlobalSkipping={isSubmitting}
      />
    );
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

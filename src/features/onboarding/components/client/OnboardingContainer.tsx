"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { DurationKey, UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { showErrorToast } from "@lib/api-client";

import { useCompleteOnboarding } from "../../hooks/mutation/useCompleteOnboarding";
import { OnboardingPresenter } from "./OnboardingPresenter";

import type { GoalPreset } from "../../constants/goal-presets";
import {
  nextStepOf,
  ONBOARDING_STEP,
  prevStepOf,
  type OnboardingStep,
} from "../../constants/wizard-steps";

export type OnboardingState = {
  step: OnboardingStep;
  usagePurpose: UsagePurposeKey | null;
  selectedGoal: GoalPreset | null;
  duration: DurationKey | null;
  weeklyPomodoroGoal: number | null;
  enableNotification: boolean | null;
};

const initialState: OnboardingState = {
  step: ONBOARDING_STEP.WELCOME,
  usagePurpose: null,
  selectedGoal: null,
  duration: null,
  weeklyPomodoroGoal: null,
  enableNotification: null,
};

/** Step 遷移の方向。「次へ」「はじめる」で forward、「戻る」で backward */
export type StepDirection = "forward" | "backward";

export const OnboardingContainer = () => {
  const router = useRouter();
  const { execute } = useCompleteOnboarding();
  const [state, setState] = useState<OnboardingState>(initialState);
  const [direction, setDirection] = useState<StepDirection>("forward");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleAdvance = useCallback((updates?: Partial<Omit<OnboardingState, "step">>) => {
    setDirection("forward");
    setState((prev) => ({ ...prev, ...updates, step: nextStepOf(prev.step) }));
  }, []);

  const handleBack = useCallback(() => {
    setDirection("backward");
    setState((prev) => ({ ...prev, step: prevStepOf(prev.step) }));
  }, []);

  const handleGlobalSkip = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await execute({});
      router.push("/tasks");
      router.refresh();
    } catch (e) {
      setIsSubmitting(false);
      showErrorToast(e, "オンボーディングのスキップに失敗しました");
    }
  }, [execute, router]);

  const handleComplete = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await execute({
        ...(state.usagePurpose !== null && { usagePurpose: state.usagePurpose }),
        ...(state.weeklyPomodoroGoal !== null && {
          weeklyPomodoroGoal: state.weeklyPomodoroGoal,
        }),
        ...(state.selectedGoal !== null && {
          goal: {
            name: state.selectedGoal.name,
            color: state.selectedGoal.color,
            ...(state.duration !== null && { duration: state.duration }),
          },
        }),
        ...(state.enableNotification !== null && {
          enableNotification: state.enableNotification,
        }),
      });
      router.push("/tasks");
      router.refresh();
    } catch (e) {
      setIsSubmitting(false);
      showErrorToast(e, "オンボーディングの保存に失敗しました");
    }
  }, [execute, router, state]);

  return (
    <OnboardingPresenter
      state={state}
      direction={direction}
      isSubmitting={isSubmitting}
      onAdvance={handleAdvance}
      onBack={handleBack}
      onGlobalSkip={handleGlobalSkip}
      onComplete={handleComplete}
    />
  );
};

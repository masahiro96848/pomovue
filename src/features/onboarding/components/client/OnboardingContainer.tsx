"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { DurationKey, UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { showErrorToast } from "@lib/api-client";

import { useCompleteOnboarding } from "../../hooks/mutation/useCompleteOnboarding";
import { OnboardingPresenter } from "./OnboardingPresenter";

import type { GoalPreset } from "../../constants/goal-presets";

export type OnboardingStep = 1 | 2 | 3 | 4 | 5 | "complete";

export type OnboardingState = {
  step: OnboardingStep;
  usagePurpose: UsagePurposeKey | null;
  selectedGoal: GoalPreset | null;
  duration: DurationKey | null;
  weeklyPomodoroGoal: number | null;
  enableNotification: boolean | null;
};

const initialState: OnboardingState = {
  step: 1,
  usagePurpose: null,
  selectedGoal: null,
  duration: null,
  weeklyPomodoroGoal: null,
  enableNotification: null,
};

const nextStepOf = (step: OnboardingStep): OnboardingStep => {
  if (step === "complete") return "complete";
  if (step === 5) return "complete";
  return (step + 1) as OnboardingStep;
};

export const OnboardingContainer = () => {
  const router = useRouter();
  const { execute } = useCompleteOnboarding();
  const [state, setState] = useState<OnboardingState>(initialState);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleAdvance = useCallback((updates?: Partial<Omit<OnboardingState, "step">>) => {
    setState((prev) => ({
      ...prev,
      ...updates,
      step: nextStepOf(prev.step),
    }));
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
      isSubmitting={isSubmitting}
      onAdvance={handleAdvance}
      onGlobalSkip={handleGlobalSkip}
      onComplete={handleComplete}
    />
  );
};

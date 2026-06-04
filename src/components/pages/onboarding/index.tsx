import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { DEFAULT_GOAL_COLOR, recommendedWeeklyGoalFor } from "./constants";
import { useCompleteOnboarding } from "./hooks/useCompleteOnboarding";
import { OnboardingPresenter } from "./presenter";

import type { components } from "@external/api-client/generated/types";
import type { LearningTimeKey, OnboardingStep, StepDirection } from "./constants";

type OnboardingComplete = components["schemas"]["OnboardingComplete"];

const DEFAULT_WEEKLY_GOAL = 10;

export const OnboardingPage = () => {
  const navigate = useNavigate();
  const { mutateAsync, isPending } = useCompleteOnboarding();

  const [step, setStep] = useState<OnboardingStep>(1);
  const [direction, setDirection] = useState<StepDirection>("forward");
  const [learningTime, setLearningTime] = useState<LearningTimeKey | null>(null);
  const [weeklyGoal, setWeeklyGoal] = useState<number>(DEFAULT_WEEKLY_GOAL);
  const [goalName, setGoalName] = useState<string>("");
  const [goalColor, setGoalColor] = useState<string>(DEFAULT_GOAL_COLOR);

  // Step 1: 学習時間を選んだら推奨目標を反映して即 Step 2 へ。
  const handleSelectTime = (key: LearningTimeKey): void => {
    setDirection("forward");
    setLearningTime(key);
    setWeeklyGoal(recommendedWeeklyGoalFor(key));
    setStep(2);
  };

  // Step 2: 週間目標を選んだら即 Step 3 へ。
  const handleSelectWeeklyGoal = (value: number): void => {
    setDirection("forward");
    setWeeklyGoal(value);
    setStep(3);
  };

  const handleBack = (): void => {
    setDirection("backward");
    setStep((prev) => (prev === 3 ? 2 : prev === 2 ? 1 : prev));
  };

  // Step 3: 「始める / スキップ」で保存し、成功したら直接 /tasks へ。
  const handleComplete = async (withGoal: boolean): Promise<void> => {
    const body: OnboardingComplete = { weeklyPomodoroGoal: weeklyGoal };
    if (learningTime) body.usagePurpose = learningTime;
    const trimmedName = goalName.trim();
    if (withGoal && trimmedName) body.goal = { name: trimmedName, color: goalColor };

    try {
      await mutateAsync(body);
      navigate("/tasks");
    } catch {
      toast.error("オンボーディングに失敗しました");
    }
  };

  return (
    <OnboardingPresenter
      step={step}
      direction={direction}
      learningTime={learningTime}
      weeklyGoal={weeklyGoal}
      recommendedWeeklyGoal={learningTime ? recommendedWeeklyGoalFor(learningTime) : weeklyGoal}
      goalName={goalName}
      goalColor={goalColor}
      isSubmitting={isPending}
      onSelectTime={handleSelectTime}
      onSelectWeeklyGoal={handleSelectWeeklyGoal}
      onGoalNameChange={setGoalName}
      onGoalColorChange={setGoalColor}
      onStart={() => handleComplete(true)}
      onSkip={() => handleComplete(false)}
      onBack={handleBack}
    />
  );
};

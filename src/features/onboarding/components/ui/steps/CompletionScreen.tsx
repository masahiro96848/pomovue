"use client";

import { Button } from "@shared/components/ui/Button";

import { DURATION_OPTIONS } from "../../../constants/durations";
import { TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { HeroEmoji } from "../shared/HeroEmoji";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

import type { OnboardingState } from "../../client/OnboardingContainer";

type Props = {
  state: OnboardingState;
  onComplete: () => void;
  onBack: () => void;
  isSubmitting: boolean;
};

export const CompletionScreen = ({ state, onComplete, onBack, isSubmitting }: Props) => {
  const durationLabel = state.duration
    ? DURATION_OPTIONS.find((o) => o.key === state.duration)?.label
    : null;
  const hasGoalDetails = state.selectedGoal !== null;
  const hasWeeklyGoal = state.weeklyPomodoroGoal !== null;
  const hasAnyConfig = hasGoalDetails || hasWeeklyGoal;
  const subtitle = hasAnyConfig
    ? "設定を保存しました。\nさっそくポモドーロを始めましょう。"
    : "いつでも設定できます。さっそく始めましょう。";

  return (
    <WizardCard
      currentStep={TOTAL_ONBOARDING_STEPS}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      headerLabel="✓ 準備完了"
      hideStepDots
      onBack={onBack}
      isLocked={isSubmitting}
      footer={
        <Button onClick={onComplete} isLoading={isSubmitting} disabled={isSubmitting}>
          ダッシュボードへ →
        </Button>
      }
    >
      <div className="text-center">
        <HeroEmoji emoji="🎉" />
        <StepHeading title="準備完了！" subtitle={subtitle} center />

        {hasAnyConfig && (
          <div className="bg-muted/40 border-border mt-7 rounded-xl border px-5 py-4 text-left sm:px-6 sm:py-5">
            {state.selectedGoal && (
              <>
                <div className="text-muted-foreground text-xs font-semibold tracking-[0.18em] uppercase">
                  最初のゴール
                </div>
                <div className="text-foreground mt-2 flex items-center gap-3 text-lg font-semibold">
                  <span className="text-2xl">{state.selectedGoal.emoji}</span>
                  <span>{state.selectedGoal.name}</span>
                </div>
              </>
            )}
            {(durationLabel || hasWeeklyGoal) && (
              <div className="text-muted-foreground mt-2 text-sm">
                {durationLabel && state.duration !== "none" && <span>{durationLabel}以内</span>}
                {durationLabel && state.duration !== "none" && hasWeeklyGoal && <span> / </span>}
                {hasWeeklyGoal && <span>週 {state.weeklyPomodoroGoal} ポモドーロ</span>}
              </div>
            )}
          </div>
        )}
      </div>
    </WizardCard>
  );
};

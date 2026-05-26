"use client";

import { Button } from "@shared/components/ui/Button";

import { DURATION_OPTIONS } from "../../../constants/durations";
import { TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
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

  return (
    <WizardCard
      currentStep={TOTAL_ONBOARDING_STEPS}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      headerLabel="✓ 完了"
      onBack={onBack}
      isLocked={isSubmitting}
      footer={
        <Button onClick={onComplete} isLoading={isSubmitting} disabled={isSubmitting}>
          ダッシュボードへ →
        </Button>
      }
    >
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-3xl">
          🎉
        </div>
        <h2 className="text-base font-bold">準備完了！</h2>
        <p className="mt-2 text-sm text-stone-500">
          {hasAnyConfig ? (
            <>
              設定を保存しました。
              <br />
              さっそくポモドーロを始めましょう。
            </>
          ) : (
            <>いつでも設定できます。さっそく始めましょう。</>
          )}
        </p>

        {hasAnyConfig && (
          <div className="mt-4 rounded-lg bg-stone-50 px-4 py-3 text-left">
            {state.selectedGoal && (
              <>
                <div className="text-[10px] font-bold tracking-wider text-stone-500">
                  最初のゴール
                </div>
                <div className="mt-1 text-sm font-semibold">
                  {state.selectedGoal.emoji} {state.selectedGoal.name}
                </div>
              </>
            )}
            {(durationLabel || hasWeeklyGoal) && (
              <div className="mt-1 text-xs text-stone-500">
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

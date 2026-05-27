"use client";

import { Button } from "@shared/components/ui/Button";

import { WEEKLY_GOAL_PRESETS } from "../../../constants/weekly-goals";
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
  const hasGoalDetails = state.selectedGoal !== null;
  const hasWeeklyGoal = state.weeklyPomodoroGoal !== null;
  const hasAnyConfig = hasGoalDetails || hasWeeklyGoal;
  const subtitle = hasAnyConfig
    ? "設定を保存しました。\nさっそくポモドーロを始めましょう。"
    : "いつでも設定できます。さっそく始めましょう。";

  // 週間目標プリセットから emoji と説明文（"約 4 時間 / 週" 等）を取得
  const weeklyPreset = state.weeklyPomodoroGoal
    ? WEEKLY_GOAL_PRESETS.find((p) => p.value === state.weeklyPomodoroGoal)
    : null;

  return (
    <WizardCard
      currentStep={TOTAL_ONBOARDING_STEPS}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      headerLabel="✓ セットアップ完了"
      onBack={onBack}
      isLocked={isSubmitting}
      footer={
        <Button onClick={onComplete} isLoading={isSubmitting} disabled={isSubmitting}>
          始めよう →
        </Button>
      }
    >
      <div className="text-center">
        <HeroEmoji emoji="🎉" />
        <StepHeading title="セットアップ完了！" subtitle={subtitle} center />

        {hasAnyConfig && (
          <div className="mt-8 space-y-3 text-left">
            {state.selectedGoal && (
              <SummaryCard
                emoji={state.selectedGoal.emoji}
                label="最初の目標"
                value={state.selectedGoal.name}
              />
            )}
            {hasWeeklyGoal && (
              <SummaryCard
                emoji={weeklyPreset?.emoji ?? "🎯"}
                label="1 週間の目標"
                value={
                  <span className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">
                      {state.weeklyPomodoroGoal}
                    </span>
                    <span className="text-base font-medium">ポモドーロ</span>
                  </span>
                }
                hint={weeklyPreset?.description}
              />
            )}
          </div>
        )}
      </div>
    </WizardCard>
  );
};

type SummaryCardProps = {
  emoji: string;
  label: string;
  value: React.ReactNode;
  hint?: string | undefined;
};

/** 完了画面のサマリーカード（emoji ブロック + ラベル + 値）*/
const SummaryCard = ({ emoji, label, value, hint }: SummaryCardProps) => (
  <div className="from-primary/10 to-primary/5 border-primary/20 flex items-center gap-4 rounded-2xl border-2 bg-gradient-to-br px-5 py-4 sm:px-6 sm:py-5">
    <div className="bg-primary/20 flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl text-3xl">
      {emoji}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-muted-foreground text-xs font-semibold tracking-[0.16em] uppercase">
        {label}
      </div>
      <div className="text-foreground mt-1 truncate text-lg font-bold sm:text-xl">{value}</div>
      {hint && <div className="text-muted-foreground mt-0.5 text-sm">{hint}</div>}
    </div>
  </div>
);

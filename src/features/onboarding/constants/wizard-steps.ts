/**
 * オンボーディングウィザードのステップ定数。
 * マジックナンバーを避けるため、Container / Presenter / 各 Step で参照する。
 */
export const ONBOARDING_STEP = {
  WELCOME: 0,
  PURPOSE: 1,
  GOAL: 2,
  WEEKLY_GOAL: 3,
  NOTIFICATION: 4,
} as const;

/** 完了画面（NOTIFICATION の次に表示）*/
export const ONBOARDING_STEP_COMPLETE = "complete" as const;

/** "X / Y" 表示の分母。WELCOME は数えない（ようこそ画面は STEP の前段）*/
export const TOTAL_ONBOARDING_STEPS = 4;

export type OnboardingStep =
  | (typeof ONBOARDING_STEP)[keyof typeof ONBOARDING_STEP]
  | typeof ONBOARDING_STEP_COMPLETE;

/** 次のステップを返す。"complete" の次は "complete"（変化なし）*/
export const nextStepOf = (step: OnboardingStep): OnboardingStep => {
  if (step === ONBOARDING_STEP_COMPLETE) return ONBOARDING_STEP_COMPLETE;
  if (step === ONBOARDING_STEP.NOTIFICATION) return ONBOARDING_STEP_COMPLETE;
  return (step + 1) as OnboardingStep;
};

/** 前のステップを返す。WELCOME より前には戻れない（変化なし）*/
export const prevStepOf = (step: OnboardingStep): OnboardingStep => {
  if (step === ONBOARDING_STEP_COMPLETE) return ONBOARDING_STEP.NOTIFICATION;
  if (step === ONBOARDING_STEP.WELCOME) return ONBOARDING_STEP.WELCOME;
  return (step - 1) as OnboardingStep;
};

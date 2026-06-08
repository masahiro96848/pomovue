import { FirstGoalSetup } from "./ui/FirstGoalSetup";
import { GoalRecommendation } from "./ui/GoalRecommendation";
import { StepTransition } from "./ui/StepTransition";
import { TimeQuestion } from "./ui/TimeQuestion";

import type { LearningTimeKey, OnboardingStep, StepDirection } from "./constants";

export type OnboardingPresenterProps = {
  step: OnboardingStep;
  direction: StepDirection;
  learningTime: LearningTimeKey | null;
  weeklyGoal: number;
  recommendedWeeklyGoal: number;
  goalName: string;
  goalColor: string;
  isSubmitting: boolean;
  onSelectTime: (key: LearningTimeKey) => void;
  onSelectWeeklyGoal: (value: number) => void;
  onGoalNameChange: (name: string) => void;
  onGoalColorChange: (color: string) => void;
  onStart: () => void;
  onSkip: () => void;
  onBack: () => void;
};

const renderStep = (props: OnboardingPresenterProps): React.ReactNode => {
  const {
    step,
    learningTime,
    weeklyGoal,
    recommendedWeeklyGoal,
    goalName,
    goalColor,
    isSubmitting,
    onSelectTime,
    onSelectWeeklyGoal,
    onGoalNameChange,
    onGoalColorChange,
    onStart,
    onSkip,
    onBack,
  } = props;

  if (step === 1) return <TimeQuestion onSelect={onSelectTime} />;
  if (step === 2) {
    return (
      <GoalRecommendation
        learningTime={learningTime}
        recommended={recommendedWeeklyGoal}
        onSelect={onSelectWeeklyGoal}
        onBack={onBack}
      />
    );
  }
  return (
    <FirstGoalSetup
      name={goalName}
      color={goalColor}
      isSubmitting={isSubmitting}
      learningTime={learningTime}
      weeklyGoal={weeklyGoal}
      onChangeName={onGoalNameChange}
      onChangeColor={onGoalColorChange}
      onStart={onStart}
      onSkip={onSkip}
      onBack={onBack}
    />
  );
};

export const OnboardingPresenter = (props: OnboardingPresenterProps) => (
  <div className="bg-background relative flex min-h-dvh flex-col items-center justify-center px-4 py-8 sm:py-12">
    <div
      aria-hidden
      className="from-primary/10 via-background to-primary/5 pointer-events-none absolute inset-0 bg-gradient-to-br"
    />

    <div className="relative w-full max-w-md sm:max-w-lg">
      <StepTransition key={String(props.step)} direction={props.direction}>
        {renderStep(props)}
      </StepTransition>
    </div>
  </div>
);

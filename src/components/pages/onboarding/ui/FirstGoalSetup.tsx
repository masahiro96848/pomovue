import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { cn } from "@shared/lib/utils";

import { GOAL_COLORS, GOAL_SUGGESTIONS, TOTAL_STEPS } from "../constants";
import { SelectionBadges } from "./SelectionBadges";
import { StepHeading } from "./StepHeading";
import { WizardCard } from "./WizardCard";

import type { LearningTimeKey } from "../constants";

type Props = {
  name: string;
  color: string;
  isSubmitting: boolean;
  learningTime: LearningTimeKey | null;
  weeklyGoal: number;
  onChangeName: (name: string) => void;
  onChangeColor: (color: string) => void;
  onStart: () => void;
  onSkip: () => void;
  onBack: () => void;
};

// Step 3: 最初のゴール。名前入力が必要なため、ここだけ「始める / スキップ」ボタンで確定する。
export const FirstGoalSetup = ({
  name,
  color,
  isSubmitting,
  learningTime,
  weeklyGoal,
  onChangeName,
  onChangeColor,
  onStart,
  onSkip,
  onBack,
}: Props) => (
  <WizardCard
    currentStep={3}
    totalSteps={TOTAL_STEPS}
    onBack={onBack}
    isLocked={isSubmitting}
    footer={
      <>
        <Button type="button" variant="ghost" disabled={isSubmitting} onClick={onSkip}>
          スキップして始める
        </Button>
        <Button type="button" isLoading={isSubmitting} disabled={!name.trim()} onClick={onStart}>
          始める →
        </Button>
      </>
    }
  >
    <SelectionBadges learningTime={learningTime} weeklyGoal={weeklyGoal} />
    <StepHeading
      title="最初のゴールを作りましょう"
      subtitle="「何のためにポモドーロをするか」を決めると続けやすくなります"
    />

    <div className="mt-7 flex flex-col gap-3">
      <Label htmlFor="onboarding-goal-name">ゴール名</Label>
      <Input
        id="onboarding-goal-name"
        placeholder="例：英語学習"
        maxLength={100}
        value={name}
        onChange={(e) => onChangeName(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {GOAL_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onChangeName(suggestion)}
            className="border-border hover:bg-muted rounded-full border px-3 py-1 text-xs transition-colors"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>

    <div className="mt-5 flex flex-col gap-3">
      <Label>カラー</Label>
      <div className="flex flex-wrap gap-2">
        {GOAL_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            onClick={() => onChangeColor(c.value)}
            className={cn(
              "size-8 rounded-full transition-transform hover:scale-110",
              color === c.value && "ring-foreground scale-110 ring-2 ring-offset-2",
            )}
            style={{ backgroundColor: c.value }}
          />
        ))}
      </div>
    </div>
  </WizardCard>
);

import { TOTAL_STEPS, WEEKLY_GOAL_PRESETS, pomodorosToHours } from "../constants";
import { OptionCard } from "./OptionCard";
import { SelectionBadges } from "./SelectionBadges";
import { StepHeading } from "./StepHeading";
import { WizardCard } from "./WizardCard";

import type { LearningTimeKey } from "../constants";

type Props = {
  learningTime: LearningTimeKey | null;
  recommended: number;
  onSelect: (value: number) => void;
  onBack: () => void;
};

// Step 2: 週間ポモドーロ目標。プリセットをタップすると即座に次のステップへ進む。
export const GoalRecommendation = ({ learningTime, recommended, onSelect, onBack }: Props) => (
  <WizardCard currentStep={2} totalSteps={TOTAL_STEPS} onBack={onBack}>
    <SelectionBadges learningTime={learningTime} />
    <StepHeading title="1 週間の集中目標は？" subtitle="後からいつでも変更できます" />

    <div className="mt-7 space-y-3">
      {WEEKLY_GOAL_PRESETS.map((preset) => (
        <OptionCard key={preset.value} emoji={preset.emoji} onClick={() => onSelect(preset.value)}>
          <span className="flex items-center gap-2 text-base font-semibold sm:text-lg">
            {preset.label}
            {preset.value === recommended && (
              <span className="bg-primary/20 text-primary rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider">
                推奨
              </span>
            )}
          </span>
          <span className="text-muted-foreground mt-0.5 block text-sm font-normal">
            {preset.description}（約 {pomodorosToHours(preset.value)} 時間）
          </span>
        </OptionCard>
      ))}
    </div>
  </WizardCard>
);

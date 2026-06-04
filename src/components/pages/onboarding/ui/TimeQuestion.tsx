import { LEARNING_TIME_OPTIONS, TOTAL_STEPS } from "../constants";
import { OptionCard } from "./OptionCard";
import { StepHeading } from "./StepHeading";
import { WizardCard } from "./WizardCard";

import type { LearningTimeKey } from "../constants";

type Props = {
  onSelect: (key: LearningTimeKey) => void;
};

// Step 1: 学習時間バケット。カードをタップすると即座に次のステップへ進む。
export const TimeQuestion = ({ onSelect }: Props) => (
  <WizardCard currentStep={1} totalSteps={TOTAL_STEPS}>
    <StepHeading
      title="1 週間にどれくらい学習しますか？"
      subtitle="回答に合わせて、無理のない週間目標を提案します"
    />

    <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {LEARNING_TIME_OPTIONS.map((option) => (
        <OptionCard key={option.key} emoji={option.emoji} onClick={() => onSelect(option.key)}>
          <span className="block font-semibold">{option.label}</span>
          <span className="text-muted-foreground block text-sm font-normal">{option.sub}</span>
        </OptionCard>
      ))}
    </div>
  </WizardCard>
);

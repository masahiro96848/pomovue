import { Button } from "@shared/components/ui/Button";

import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { HeroEmoji } from "../shared/HeroEmoji";
import { HintBadge } from "../shared/HintBadge";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  onStart: () => void;
};

// Step 1 は「ようこそ」画面なので全体スキップは表示しない。
// 「はじめる」を押した後の各 Step に右上のスキップを置く。
export const Step1Welcome = ({ onStart }: Props) => (
  <WizardCard
    currentStep={ONBOARDING_STEP.WELCOME}
    totalSteps={TOTAL_ONBOARDING_STEPS}
    footer={
      <Button onClick={onStart} className="w-full">
        はじめる
      </Button>
    }
  >
    <div className="text-center">
      <HeroEmoji emoji="🍅" />
      <StepHeading
        title="Pomovue へようこそ"
        subtitle={"集中と振り返りで継続するアプリです"}
        center
      />
      <div className="mt-8">
        <HintBadge emoji="⏱️">3 分で初期設定が完了します</HintBadge>
      </div>
    </div>
  </WizardCard>
);

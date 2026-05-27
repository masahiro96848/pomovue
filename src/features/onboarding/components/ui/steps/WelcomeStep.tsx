import { Button } from "@shared/components/ui/Button";

import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { HeroEmoji } from "../shared/HeroEmoji";
import { HintBadge } from "../shared/HintBadge";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  onStart: () => void;
};

/** Welcome 画面は STEP X / Y には含めず「ようこそ」ラベルで案内する。*/
export const WelcomeStep = ({ onStart }: Props) => (
  <WizardCard
    currentStep={ONBOARDING_STEP.WELCOME}
    totalSteps={TOTAL_ONBOARDING_STEPS}
    headerLabel="ようこそ"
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
        subtitle="集中と振り返りで継続するアプリです"
        center
      />
      <div className="mt-8">
        <HintBadge emoji="⏱️">30 秒で初期設定が完了します</HintBadge>
      </div>
    </div>
  </WizardCard>
);

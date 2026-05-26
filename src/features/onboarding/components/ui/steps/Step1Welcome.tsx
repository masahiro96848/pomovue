import { Button } from "@shared/components/ui/Button";

import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  onStart: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

export const Step1Welcome = ({ onStart, onGlobalSkip, isGlobalSkipping }: Props) => (
  <WizardCard
    currentStep={ONBOARDING_STEP.WELCOME}
    totalSteps={TOTAL_ONBOARDING_STEPS}
    onGlobalSkip={onGlobalSkip}
    isGlobalSkipping={isGlobalSkipping}
    footer={
      <Button onClick={onStart} className="w-full">
        はじめる
      </Button>
    }
  >
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-3xl">
        🍅
      </div>
      <h1 className="text-lg font-bold">Pomovue へようこそ</h1>
      <p className="mt-2 text-sm text-stone-500">
        集中と振り返りで
        <br />
        継続するアプリです
      </p>
      <div className="mt-6 rounded-lg bg-orange-50 px-3 py-2 text-xs text-stone-600">
        3 分で初期設定が完了します
      </div>
    </div>
  </WizardCard>
);

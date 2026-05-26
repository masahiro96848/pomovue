"use client";

import { useState } from "react";

import { Button } from "@shared/components/ui/Button";
import { registerPushSubscription } from "@shared/lib/push-subscription";

import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { HeroEmoji } from "../shared/HeroEmoji";
import { HintBadge } from "../shared/HintBadge";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

type Props = {
  onNext: (enableNotification: boolean) => void;
  onBack: () => void;
  onGlobalSkip: () => void;
  isGlobalSkipping: boolean;
};

export const Step5Notification = ({ onNext, onBack, onGlobalSkip, isGlobalSkipping }: Props) => {
  const [isRequesting, setIsRequesting] = useState<boolean>(false);

  const handleEnable = async () => {
    setIsRequesting(true);
    // 通知許可 + FCM トークン登録はベストエフォート。失敗してもオンボーディングを止めない。
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      await registerPushSubscription();
    } catch {
      // ignore — 完了画面へ進める
    }
    setIsRequesting(false);
    onNext(true);
  };

  const handleDecline = () => {
    onNext(false);
  };

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.NOTIFICATION}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
      onGlobalSkip={onGlobalSkip}
      isGlobalSkipping={isGlobalSkipping}
      isLocked={isRequesting}
      footer={
        <>
          <Button variant="ghost" onClick={handleDecline} disabled={isRequesting}>
            今はしない
          </Button>
          <Button onClick={handleEnable} isLoading={isRequesting} disabled={isRequesting}>
            有効にする
          </Button>
        </>
      }
    >
      <div className="text-center">
        <HeroEmoji emoji="🔔" />
        <StepHeading
          title="通知を有効にしますか？"
          subtitle="ポモドーロ完了時にお知らせします"
          center
        />
        <div className="mt-7">
          <HintBadge emoji="💡" tone="info">
            タブを閉じても通知が届きます
          </HintBadge>
        </div>
      </div>
    </WizardCard>
  );
};

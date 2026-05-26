"use client";

import { useState } from "react";

import { Button } from "@shared/components/ui/Button";
import { registerPushSubscription } from "@shared/lib/push-subscription";

import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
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
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-3xl">
          🔔
        </div>
        <h2 className="text-base font-bold">通知を有効にしますか？</h2>
        <p className="mt-2 text-sm text-stone-500">
          ポモドーロ完了時に
          <br />
          お知らせします
        </p>
        <div className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-xs text-stone-600">
          💡 タブを閉じても通知が届きます
        </div>
      </div>
    </WizardCard>
  );
};

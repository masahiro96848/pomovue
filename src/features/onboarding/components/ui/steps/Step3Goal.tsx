"use client";

import { useState } from "react";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { GOAL_PRESETS, type GoalPreset } from "../../../constants/goal-presets";
import { ONBOARDING_STEP, TOTAL_ONBOARDING_STEPS } from "../../../constants/wizard-steps";
import { OptionCard } from "../shared/OptionCard";
import { SelectionBadges } from "../shared/SelectionBadges";
import { StepHeading } from "../shared/StepHeading";
import { WizardCard } from "../shared/WizardCard";

/** 自由入力時のデフォルト emoji と color。後でユーザーがゴール詳細から編集できる */
const CUSTOM_GOAL_EMOJI = "✨";
const CUSTOM_GOAL_COLOR = "#f97316";
const GOAL_NAME_MAX_LENGTH = 100;

type Props = {
  usagePurpose: UsagePurposeKey | null;
  /** 戻ってきた時に「自由入力で submit したゴール」を復元するための値 */
  initialGoal: GoalPreset | null;
  onSelect: (goal: GoalPreset) => void;
  onBack: () => void;
};

export const Step3Goal = ({ usagePurpose, initialGoal, onSelect, onBack }: Props) => {
  const purposeKey = usagePurpose ?? "study";
  const presets = GOAL_PRESETS[purposeKey];

  // initialGoal がプリセットに含まれない = 過去に自由入力で submit したゴール
  const isInitialCustom = initialGoal !== null && !presets.some((p) => p.name === initialGoal.name);

  const [isCustomMode, setIsCustomMode] = useState<boolean>(isInitialCustom);
  const [customText, setCustomText] = useState<string>(isInitialCustom ? initialGoal.name : "");

  const trimmedCustomText = customText.trim();
  const canSubmitCustom = trimmedCustomText.length > 0;

  // 「他の目標を入力…」のトグル: 開閉切替 + 閉じる時は入力内容をクリア
  const toggleCustomMode = (): void => {
    setIsCustomMode((prev) => {
      if (prev) setCustomText("");
      return !prev;
    });
  };

  const handleCustomSubmit = (): void => {
    if (!canSubmitCustom) return;
    onSelect({
      name: trimmedCustomText,
      emoji: CUSTOM_GOAL_EMOJI,
      color: CUSTOM_GOAL_COLOR,
    });
  };

  const handleCustomKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter" && canSubmitCustom) {
      e.preventDefault();
      handleCustomSubmit();
    }
  };

  return (
    <WizardCard
      currentStep={ONBOARDING_STEP.GOAL}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      onBack={onBack}
    >
      <SelectionBadges usagePurpose={usagePurpose} />
      <StepHeading title="最初の目標を選びましょう" subtitle="後から自由に編集・追加できます" />

      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* プリセット: isCustomMode 中でも常にタップ可能。タップで即遷移（カスタム入力は破棄）*/}
        {presets.map((preset) => (
          <OptionCard
            key={preset.name}
            selected={false}
            emoji={preset.emoji}
            onClick={() => onSelect(preset)}
          >
            {preset.name}
          </OptionCard>
        ))}
        {/* 自由入力カード: トグル動作で開閉。閉じた時は入力もクリア */}
        <button
          type="button"
          onClick={toggleCustomMode}
          aria-pressed={isCustomMode}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl border-2 border-dashed px-4 py-3.5 text-base font-medium transition active:scale-[0.98] sm:gap-4 sm:px-5 sm:py-4",
            isCustomMode
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground bg-card",
          )}
        >
          <span className="text-2xl">✏️</span>
          <span className="flex-1 text-left">他の目標を入力…</span>
        </button>
      </div>

      {isCustomMode && (
        <div className="bg-primary/10 border-primary mt-4 rounded-xl border-2 p-4 sm:p-5">
          <label
            htmlFor="custom-goal-input"
            className="text-primary mb-2 block text-xs font-bold tracking-wider uppercase"
          >
            自由に入力
          </label>
          <div className="flex gap-2">
            <input
              id="custom-goal-input"
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              onKeyDown={handleCustomKeyDown}
              placeholder="例: 統計検定 2 級の取得"
              maxLength={GOAL_NAME_MAX_LENGTH}
              autoFocus
              className="bg-card border-border focus:border-primary flex-1 rounded-lg border px-4 py-2.5 text-sm transition outline-none"
            />
            <Button onClick={handleCustomSubmit} disabled={!canSubmitCustom}>
              追加
            </Button>
          </div>
        </div>
      )}
    </WizardCard>
  );
};

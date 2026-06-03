import { useEffect, useState } from "react";
import { PiTargetDuotone } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import { GoalNumberInput } from "./ui/GoalNumberInput";

const DEFAULT_WEEKLY_GOAL = 6;

type Props = {
  currentGoal: number | null;
  isSaving: boolean;
  onSave: (value: number) => Promise<void>;
};

export const WeeklyGoalPresenter = ({ currentGoal, isSaving, onSave }: Props) => {
  const [selectedValue, setSelectedValue] = useState<number>(currentGoal ?? DEFAULT_WEEKLY_GOAL);

  useEffect(() => {
    if (currentGoal !== null) setSelectedValue(currentGoal);
  }, [currentGoal]);

  const isUnchanged = currentGoal === selectedValue;

  const handleSave = (): void => {
    void onSave(selectedValue);
  };

  return (
    <div className="border-border bg-card rounded-xl border">
      <div className="border-border border-b px-4 py-4 sm:px-6">
        <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
          <PiTargetDuotone className="text-muted-foreground size-4" />
          週間ポモドーロ目標
        </h3>
        <p className="text-muted-foreground mt-0.5 text-xs">
          毎週どのくらい集中したいかを設定します。Today と Review に反映されます。
        </p>
      </div>

      <div className="flex flex-col gap-5 px-4 py-5 sm:px-6">
        <div className="flex items-baseline gap-2">
          <span className="text-muted-foreground text-xs">現在の目標:</span>
          {currentGoal !== null ? (
            <span className="text-foreground text-base font-bold">{currentGoal}回 / 週</span>
          ) : (
            <span className="text-muted-foreground text-xs">未設定</span>
          )}
        </div>

        <GoalNumberInput value={selectedValue} onChange={setSelectedValue} />

        <div className="flex items-center justify-end">
          <Button
            type="button"
            onClick={handleSave}
            disabled={isUnchanged || isSaving}
            isLoading={isSaving}
          >
            保存する
          </Button>
        </div>
      </div>
    </div>
  );
};

"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { showErrorToast } from "@lib/api-client";

import { useUpdateWeeklyGoal } from "@features/settings/hooks/mutation/useUpdateWeeklyGoal";
import { useGetProfile } from "@features/settings/hooks/query/useGetProfile";

import { WeeklyGoalPresenter } from "./WeeklyGoalPresenter";

const DEFAULT_INITIAL_VALUE = 5;

export const WeeklyGoalContainer = () => {
  const { data: profile, isLoading, refetch } = useGetProfile();
  const { execute: updateWeeklyGoal } = useUpdateWeeklyGoal();

  const currentGoal = profile?.weeklyPomodoroGoal ?? null;
  const [selectedValue, setSelectedValue] = useState<number>(currentGoal ?? DEFAULT_INITIAL_VALUE);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // プロフィール取得完了 / 再取得時にフォーム状態を初期化する（保存後の refetch も含む）
  // CLAUDE.md のフォーム/モーダルリセット例外パターン
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedValue(currentGoal ?? DEFAULT_INITIAL_VALUE);
  }, [currentGoal]);

  const handleSave = async (): Promise<void> => {
    setIsSaving(true);
    try {
      await updateWeeklyGoal({ weeklyPomodoroGoal: selectedValue, applyFrom: "this_week" });
      toast.success("週間目標を保存しました");
      refetch();
    } catch (error) {
      showErrorToast(error, "週間目標の保存に失敗しました");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <WeeklyGoalPresenter
      currentGoal={currentGoal}
      isLoading={isLoading}
      selectedValue={selectedValue}
      isSaving={isSaving}
      onChangeValue={setSelectedValue}
      onSaveClick={() => void handleSave()}
    />
  );
};

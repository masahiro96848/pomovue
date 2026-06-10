import { useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@shared/hooks/useAuth";

import { useUpsertReviewNote } from "./components/update/hooks/useUpsertReviewNote";
import { useGetWeeklyReview } from "./components/week/hooks/useGetWeeklyReview";
import { ReviewTemplate } from "./template";

export const ReviewPage = () => {
  // null = 直前の完結週。週移動でナビゲーションの日付をセットする。
  const [weekStart, setWeekStart] = useState<string | null>(null);

  const { user } = useAuth();
  const { data, isPending, isError } = useGetWeeklyReview(weekStart);
  const { mutateAsync, isPending: isSavingMemo } = useUpsertReviewNote();

  const handlePrev = (): void => {
    const prev = data?.navigation.prevWeekStart;
    if (prev) setWeekStart(prev);
  };

  const handleNext = (): void => {
    const next = data?.navigation.nextWeekStart;
    if (next) setWeekStart(next);
  };

  const handleSaveMemo = async (memo: string): Promise<void> => {
    const weekStartDate = data?.review?.weekStartDate;
    if (!weekStartDate) return;
    try {
      await mutateAsync({ weekStartDate, memo: memo || null });
      toast.success("メモを保存しました");
    } catch {
      toast.error("メモの保存に失敗しました");
    }
  };

  return (
    <ReviewTemplate
      data={data}
      weeklyPomodoroGoal={user?.weeklyPomodoroGoal ?? null}
      isPending={isPending}
      isError={isError}
      isSavingMemo={isSavingMemo}
      onPrev={handlePrev}
      onNext={handleNext}
      onSaveMemo={handleSaveMemo}
    />
  );
};

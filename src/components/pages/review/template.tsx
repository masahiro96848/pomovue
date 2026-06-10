import { memo } from "react";
import { PiNotebookDuotone } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { formatDateWithDay } from "@shared/lib/date";

import { ReviewWeekPresenter } from "./components/week/presenter";
import { WeekSelector } from "./components/week/ui/WeekSelector";

import type { components } from "@external/api-client/generated/types";

type WeeklyReviewData = components["schemas"]["WeeklyReviewData"];

type Props = {
  data: WeeklyReviewData | undefined;
  weeklyPomodoroGoal: number | null;
  isPending: boolean;
  isError: boolean;
  isSavingMemo: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSaveMemo: (memo: string) => void;
};

export const ReviewTemplate = memo(
  ({
    data,
    weeklyPomodoroGoal,
    isPending,
    isError,
    isSavingMemo,
    onPrev,
    onNext,
    onSaveMemo,
  }: Props) => {
    const review = data?.review ?? null;

    const weekSelector = review ? (
      <WeekSelector
        label={`${formatDateWithDay(review.weekStartDate)} 〜 ${formatDateWithDay(review.weekEndDate)}`}
        navigation={data?.navigation ?? { prevWeekStart: null, nextWeekStart: null }}
        onPrev={onPrev}
        onNext={onNext}
      />
    ) : null;

    const renderBody = () => {
      if (isPending) return <PageLoading />;
      if (isError || !review) {
        return (
          <EmptyState
            icon={<PiNotebookDuotone className="text-muted-foreground size-6" />}
            title="振り返りの旅はここから"
            description="最初の1週間を記録すると、あなた専用のレビューが自動で届きます。"
          />
        );
      }
      return (
        <ReviewWeekPresenter
          review={review}
          prevWeekSummary={data?.prevWeekSummary ?? null}
          stats={data?.stats ?? null}
          planSummary={data?.planSummary ?? null}
          weeklyPomodoroGoal={weeklyPomodoroGoal}
          isSavingMemo={isSavingMemo}
          onSaveMemo={onSaveMemo}
        />
      );
    };

    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageHeader
          englishLabel="Reviews"
          title="週次振り返り"
          description="がんばった1週間をふりかえって、次の一歩につなげよう。"
          action={weekSelector}
        />
        {renderBody()}
      </div>
    );
  },
);

ReviewTemplate.displayName = "ReviewTemplate";

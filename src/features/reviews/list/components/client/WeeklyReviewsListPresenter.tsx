"use client";

import { useMemo } from "react";
import { PiNotebookDuotone } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";

import { MonthSection } from "../../../detail/components/ui/MonthSection";

import type { WeeklyReview } from "../../types/review";

type Props = {
  data: WeeklyReview[];
  isLoading: boolean;
};

function getMonthLabel(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

export function WeeklyReviewsListPresenter({ data, isLoading }: Props) {
  const grouped = useMemo(() => {
    const map = new Map<string, WeeklyReview[]>();
    for (const review of data) {
      const label = getMonthLabel(review.weekStartDate);
      const group = map.get(label);
      if (group) {
        group.push(review);
      } else {
        map.set(label, [review]);
      }
    }
    return Array.from(map.entries());
  }, [data]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader
        englishLabel="Reviews"
        title="週次レビュー"
        description="1週間を振り返り、次の週をより良くするための場所。"
      />

      {/* レビューリスト */}
      {grouped.length === 0 ? (
        <EmptyState
          icon={<PiNotebookDuotone className="text-muted-foreground size-6" />}
          title="レビューはまだありません"
          description="最初の1週間の記録が溜まると、自動でレビューが生成されます。"
        />
      ) : (
        <div className="flex flex-col gap-6">
          {grouped.map(([label, reviews]) => (
            <MonthSection key={label} label={label} reviews={reviews} />
          ))}
        </div>
      )}
    </div>
  );
}

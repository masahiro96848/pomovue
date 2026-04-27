"use client";

import { useMemo, useState } from "react";
import { PiNotebookDuotone } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { Select } from "@shared/components/ui/Select";

import { MonthSection } from "../../../detail/components/ui/MonthSection";

import type { WeeklyReview } from "../../types/review";

type Props = {
  data: WeeklyReview[];
  isLoading: boolean;
};

function getYear(dateStr: string): string {
  return `${new Date(dateStr).getFullYear()}`;
}

function getMonthLabel(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}月`;
}

export function WeeklyReviewsListPresenter({ data, isLoading }: Props) {
  const yearOptions = useMemo(() => {
    const years = new Set<string>();
    for (const review of data) {
      years.add(getYear(review.weekStartDate));
    }
    return Array.from(years).map((y) => {
      const count = data
        .filter((r) => getYear(r.weekStartDate) === y)
        .reduce((sum, r) => sum + r.pomodoroCount, 0);
      return { value: y, label: `${y}年（${count}ポモドーロ）` };
    });
  }, [data]);

  const [selectedYear, setSelectedYear] = useState<string>(() => `${new Date().getFullYear()}`);

  const monthGroups = useMemo(() => {
    const filtered = data.filter((r) => getYear(r.weekStartDate) === selectedYear);
    const map = new Map<string, WeeklyReview[]>();
    for (const review of filtered) {
      const label = getMonthLabel(review.weekStartDate);
      const group = map.get(label);
      if (group) {
        group.push(review);
      } else {
        map.set(label, [review]);
      }
    }
    return Array.from(map.entries());
  }, [data, selectedYear]);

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
      {data.length === 0 ? (
        <EmptyState
          icon={<PiNotebookDuotone className="text-muted-foreground size-6" />}
          title="レビューはまだありません"
          description="最初の1週間の記録が溜まると、自動でレビューが生成されます。"
        />
      ) : (
        <div className="flex flex-col gap-6">
          <Select
            value={selectedYear}
            onChange={setSelectedYear}
            options={yearOptions}
            className="max-w-[240px]"
          />

          <div className="flex flex-col gap-6">
            {monthGroups.map(([label, reviews]) => (
              <MonthSection key={label} label={label} reviews={reviews} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

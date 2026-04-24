"use client";

import { useEffect, useMemo, useState } from "react";
import { PiNotebookDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { MonthSection } from "./components/MonthSection";
import { fetchWeeklyReviews } from "./fetchers/fetchWeeklyReviews";

import type { WeeklyReview } from "./types";

type ReviewsState = {
  data: WeeklyReview[];
  isLoading: boolean;
};

function getMonthLabel(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

export function WeeklyReviewsPage() {
  const [state, setState] = useState<ReviewsState>({ data: [], isLoading: true });

  useEffect(() => {
    let cancelled = false;
    fetchWeeklyReviews()
      .then((data) => {
        if (!cancelled) setState({ data, isLoading: false });
      })
      .catch(() => {
        if (!cancelled) {
          setState({ data: [], isLoading: false });
          toast.error("レビューの取得に失敗しました");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, WeeklyReview[]>();
    for (const review of state.data) {
      const label = getMonthLabel(review.weekStartDate);
      const group = map.get(label);
      if (group) {
        group.push(review);
      } else {
        map.set(label, [review]);
      }
    }
    return Array.from(map.entries());
  }, [state.data]);

  if (state.isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* ヘッダー */}
      <div className="mb-6 sm:mb-8">
        <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
          Reviews
        </p>
        <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
          週次レビュー
        </h1>
        <p className="text-muted-foreground mt-1.5 max-w-prose text-sm leading-relaxed">
          1週間を振り返り、次の週をより良くするための場所。
        </p>
      </div>

      {/* レビューリスト */}
      {grouped.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <div className="bg-muted flex size-12 items-center justify-center rounded-full">
            <PiNotebookDuotone className="text-muted-foreground size-6" />
          </div>
          <p className="text-foreground text-base font-medium">まだレビューがありません</p>
          <p className="text-muted-foreground text-sm">
            週が始まると自動的にレビューが作成されます
          </p>
        </div>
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

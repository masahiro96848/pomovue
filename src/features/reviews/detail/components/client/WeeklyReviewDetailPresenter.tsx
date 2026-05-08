"use client";

import Link from "next/link";
import { PiArrowLeftBold } from "react-icons/pi";

import { PageLoading } from "@shared/components/shared/PageLoading";
import { formatShortDateWithDay } from "@shared/lib/date";

import { FocusLevelSection } from "../ui/FocusLevelSection";
import { InterruptionStatsSection } from "../ui/InterruptionStatsSection";
import { SummaryCards } from "../ui/SummaryCards";
import { WeeklyStatsSection } from "../ui/WeeklyStatsSection";

import type { WeeklyReviewDetail, WeeklyReviewStats } from "../../types/review";

type Props = {
  review: WeeklyReviewDetail | null;
  stats: WeeklyReviewStats | null;
  isLoading: boolean;
};

export const WeeklyReviewDetailPresenter = ({ review, stats, isLoading }: Props) => {
  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  if (!review || !stats) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="text-muted-foreground py-12 text-center text-sm">
          レビューが見つかりません
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* ヘッダー */}
      <div className="mb-8">
        <Link
          href="/review"
          className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <PiArrowLeftBold className="size-3.5" />
          一覧に戻る
        </Link>
        <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
          {formatShortDateWithDay(review.weekStartDate)} 〜{" "}
          {formatShortDateWithDay(review.weekEndDate)}
        </h1>
      </div>

      <div className="flex flex-col gap-6">
        {/* サマリーカード */}
        <SummaryCards summary={review.summary} />

        {/* 曜日別 + ゴール別 */}
        <WeeklyStatsSection byDayOfWeek={stats.byDayOfWeek} byGoal={stats.byGoal} />

        {/* 集中度分布 */}
        <FocusLevelSection data={stats.byFocusLevel} />

        {/* 中断統計 */}
        <InterruptionStatsSection data={stats.interruptionStats} />
      </div>
    </div>
  );
};

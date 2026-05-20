"use client";

import Link from "next/link";
import {
  PiArrowRightBold,
  PiCalendarDuotone,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiNotebookDuotone,
} from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { formatDateWithDay } from "@shared/lib/date";

import { DailyPomodoroSection } from "../ui/DailyPomodoroSection";
import { FocusLevelSection } from "../ui/FocusLevelSection";
import { GoalBreakdownSection } from "../ui/GoalBreakdownSection";
import { InterruptionStatsSection } from "../ui/InterruptionStatsSection";
import { MemoSection } from "../ui/memo/MemoSection";
import { SummaryCards } from "../ui/SummaryCards";
import { WeeklyDiffSummary } from "../ui/WeeklyDiffSummary";

import type {
  WeeklyReview,
  WeeklyReviewNavigation,
  WeeklyReviewStats,
  WeeklySummary,
} from "../../types/review";

type Props = {
  review: WeeklyReview | null;
  prevWeekSummary: WeeklySummary | null;
  stats: WeeklyReviewStats | null;
  navigation: WeeklyReviewNavigation;
  isLoading: boolean;
  isSavingMemo: boolean;
  memo: string;
  onPrev: () => void;
  onNext: () => void;
  onMemoChange: (value: string) => void;
  onSaveMemo: () => void;
};

export const WeeklyReviewPresenter = ({
  review,
  prevWeekSummary,
  stats,
  navigation,
  isLoading,
  isSavingMemo,
  memo,
  onPrev,
  onNext,
  onMemoChange,
  onSaveMemo,
}: Props) => {
  if (isLoading) {
    return (
      <div className="px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader
        englishLabel="Reviews"
        title="週次振り返り"
        description="がんばった1週間をふりかえって、次の一歩につなげよう。"
      />

      {!review ? (
        <EmptyState
          icon={<PiNotebookDuotone className="text-muted-foreground size-6" />}
          title="振り返りの旅はここから"
          description="最初の1週間を記録すると、あなた専用のレビューが自動で届きます。"
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* 週セレクター + 先週比較 */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="border-border bg-card flex items-center justify-between rounded-xl border px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 flex size-9 items-center justify-center rounded-lg">
                  <PiCalendarDuotone className="text-primary size-4.5" />
                </div>
                <h2 className="text-foreground text-sm font-semibold sm:text-base">
                  {formatDateWithDay(review.weekStartDate)} 〜{" "}
                  {formatDateWithDay(review.weekEndDate)}
                </h2>
              </div>
              <div className="ml-3 flex items-center gap-1">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!navigation.prevWeekStart}
                  className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30"
                  aria-label="前の週"
                >
                  <PiCaretLeftBold className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!navigation.nextWeekStart}
                  className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30"
                  aria-label="次の週"
                >
                  <PiCaretRightBold className="size-3.5" />
                </button>
              </div>
            </div>

            {/* 先週との比較ラベル */}
            <WeeklyDiffSummary summary={review.summary} prevWeekSummary={prevWeekSummary} />
          </div>

          {/* サマリーカード */}
          <SummaryCards summary={review.summary} />

          {/* メインコンテンツ: デスクトップで左右2カラム */}
          <div className="flex flex-col gap-6 lg:flex-row lg:justify-between">
            {/* 左カラム: 統計データ */}
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {stats && (
                <>
                  {/* 曜日別 + ゴール別（横並び） */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <DailyPomodoroSection byDayOfWeek={stats.byDayOfWeek} />
                    <GoalBreakdownSection byGoal={stats.byGoal} />
                  </div>

                  {/* 集中度 + 中断統計（横並び） */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FocusLevelSection data={stats.byFocusLevel} />
                    <InterruptionStatsSection data={stats.interruptionStats} />
                  </div>
                </>
              )}
            </div>

            {/* 右カラム: ひとことメモ */}
            <div className="w-full lg:w-[480px] lg:shrink-0 lg:self-start">
              <MemoSection
                memo={memo}
                isSaving={isSavingMemo}
                onMemoChange={onMemoChange}
                onSave={onSaveMemo}
              />
            </div>
          </div>

          {/* 来週の計画への導線 */}
          <div className="flex justify-center pb-4">
            <Link
              href="/tasks"
              className="text-muted-foreground hover:text-primary flex items-center gap-1.5 text-sm font-medium transition-colors"
            >
              来週の計画を立てましょう
              <PiArrowRightBold className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

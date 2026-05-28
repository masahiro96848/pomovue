"use client";

import Link from "next/link";
import {
  PiArrowRightBold,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiFireDuotone,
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
import { TimeOfDaySection } from "../ui/TimeOfDaySection";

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

  const weekSelector = review ? (
    <WeekSelector
      label={`${formatDateWithDay(review.weekStartDate)} 〜 ${formatDateWithDay(review.weekEndDate)}`}
      navigation={navigation}
      onPrev={onPrev}
      onNext={onNext}
    />
  ) : null;

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader
        englishLabel="Reviews"
        title="週次振り返り"
        description="がんばった1週間をふりかえって、次の一歩につなげよう。"
        action={weekSelector}
      />

      {!review ? (
        <EmptyState
          icon={<PiNotebookDuotone className="text-muted-foreground size-6" />}
          title="振り返りの旅はここから"
          description="最初の1週間を記録すると、あなた専用のレビューが自動で届きます。"
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* ストリークバッジ */}
          {stats && stats.maxStreak > 0 && (
            <div className="border-border/60 bg-card inline-flex w-fit items-center gap-2.5 rounded-full border px-4 py-2">
              <PiFireDuotone className="size-5 text-orange-500" />
              <span className="text-sm">
                今週の最長連続稼働{" "}
                <span className="text-foreground font-bold tabular-nums">{stats.maxStreak} 日</span>
              </span>
            </div>
          )}

          {/* サマリーカード (先週比を内蔵) */}
          <SummaryCards summary={review.summary} prevWeekSummary={prevWeekSummary} />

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

                  {/* 時間帯別の集中分布 */}
                  <TimeOfDaySection data={stats.byTimeOfDay} />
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

type WeekSelectorProps = {
  label: string;
  navigation: WeeklyReviewNavigation;
  onPrev: () => void;
  onNext: () => void;
};

const WeekSelector = ({ label, navigation, onPrev, onNext }: WeekSelectorProps) => (
  <div className="border-border bg-card inline-flex items-center gap-1 rounded-full border px-1.5 py-1">
    <button
      type="button"
      onClick={onPrev}
      disabled={!navigation.prevWeekStart}
      className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30"
      aria-label="前の週"
    >
      <PiCaretLeftBold className="size-3.5" />
    </button>
    <span className="text-foreground px-2 text-sm font-semibold tabular-nums">{label}</span>
    <button
      type="button"
      onClick={onNext}
      disabled={!navigation.nextWeekStart}
      className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30"
      aria-label="次の週"
    >
      <PiCaretRightBold className="size-3.5" />
    </button>
  </div>
);

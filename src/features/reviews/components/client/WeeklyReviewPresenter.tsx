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

import { FocusLevelSection } from "../ui/FocusLevelSection";
import { InterruptionStatsSection } from "../ui/InterruptionStatsSection";
import { ReflectionNoteSection } from "../ui/reflection-note/ReflectionNoteSection";
import { SummaryCards } from "../ui/SummaryCards";
import { WeeklyStatsSection } from "../ui/WeeklyStatsSection";

import type {
  ReflectionNote,
  WeeklyReview,
  WeeklyReviewNavigation,
  WeeklyReviewStats,
} from "../../types/review";

type Props = {
  review: WeeklyReview | null;
  stats: WeeklyReviewStats | null;
  navigation: WeeklyReviewNavigation;
  isLoading: boolean;
  isEditingNote: boolean;
  isSavingNote: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSaveNote: (note: ReflectionNote) => void;
  onEditNote: () => void;
  onDirtyChange: (isDirty: boolean) => void;
};

export const WeeklyReviewPresenter = ({
  review,
  stats,
  navigation,
  isLoading,
  isEditingNote,
  isSavingNote,
  onPrev,
  onNext,
  onSaveNote,
  onEditNote,
  onDirtyChange,
}: Props) => {
  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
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
          {/* 週セレクター */}
          <div className="border-border bg-card flex items-center justify-between rounded-xl border px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 flex size-9 items-center justify-center rounded-lg">
                <PiCalendarDuotone className="text-primary size-4.5" />
              </div>
              <h2 className="text-foreground text-sm font-semibold sm:text-base">
                {formatDateWithDay(review.weekStartDate)} 〜 {formatDateWithDay(review.weekEndDate)}
              </h2>
            </div>
            <div className="flex items-center gap-1">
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

          {/* サマリーカード */}
          <SummaryCards summary={review.summary} />

          {/* メインコンテンツ: デスクトップで2カラム */}
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            {/* 左カラム: 統計データ */}
            <div className="flex flex-col gap-6">
              {stats && (
                <>
                  <WeeklyStatsSection byDayOfWeek={stats.byDayOfWeek} byGoal={stats.byGoal} />
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    <FocusLevelSection data={stats.byFocusLevel} />
                    <InterruptionStatsSection data={stats.interruptionStats} />
                  </div>
                </>
              )}
            </div>

            {/* 右カラム: ふりかえりノート */}
            <div className="lg:sticky lg:top-6 lg:self-start">
              <ReflectionNoteSection
                note={review.reflectionNote}
                isEditing={isEditingNote}
                isSaving={isSavingNote}
                onSave={onSaveNote}
                onEdit={onEditNote}
                onDirtyChange={onDirtyChange}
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

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PiArrowLeftBold } from "react-icons/pi";
import { toast } from "sonner";

import { FocusLevelSection } from "./components/FocusLevelSection";
import { InterruptionStatsSection } from "./components/InterruptionStatsSection";
import { SummaryCards } from "./components/SummaryCards";
import { TaskRankingSection } from "./components/TaskRankingSection";
import { WeeklyStatsSection } from "./components/WeeklyStatsSection";
import { fetchWeeklyReview } from "./fetchers/fetchWeeklyReview";
import { fetchWeeklyReviewStats } from "./fetchers/fetchWeeklyReviewStats";

import type { WeeklyReviewDetail, WeeklyReviewStats } from "./types";

type WeeklyReviewDetailPageProps = {
  id: string;
};

const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

function formatHeaderDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}（${DAY_LABELS[d.getDay()]}）`;
}

export function WeeklyReviewDetailPage({ id }: WeeklyReviewDetailPageProps) {
  const [review, setReview] = useState<WeeklyReviewDetail | null>(null);
  const [stats, setStats] = useState<WeeklyReviewStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchWeeklyReview(id), fetchWeeklyReviewStats(id)])
      .then(([reviewData, statsData]) => {
        if (!cancelled) {
          setReview(reviewData);
          setStats(statsData);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoading(false);
          toast.error("レビューの取得に失敗しました");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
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
      <div className="mb-6 sm:mb-8">
        <Link
          href="/review"
          className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <PiArrowLeftBold className="size-3.5" />
          一覧に戻る
        </Link>
        <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
          {formatHeaderDate(review.weekStartDate)} 〜 {formatHeaderDate(review.weekEndDate)}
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

        {/* タスク別ランキング */}
        <TaskRankingSection tasks={review.taskRanking} />
      </div>
    </div>
  );
}

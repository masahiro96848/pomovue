"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiKanbanDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { PageLoading } from "@shared/components/shared/PageLoading";

import { FocusLevelSection } from "./components/FocusLevelSection";
import { InterruptionStatsSection } from "./components/InterruptionStatsSection";
import { SummaryCards } from "./components/SummaryCards";
import { TaskRankingSection } from "./components/TaskRankingSection";
import { WeeklyStatsSection } from "./components/WeeklyStatsSection";
import { fetchWeeklyReview } from "./fetchers/fetchWeeklyReview";
import { fetchWeeklyReviewStats } from "./fetchers/fetchWeeklyReviewStats";

import type { WeeklyReviewDetail, WeeklyReviewStats } from "./types/review";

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

        {/* 来週を計画する */}
        <section className="border-border bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="flex items-center gap-2 border-b px-5 py-4">
            <PiKanbanDuotone className="text-primary size-5" />
            <h2 className="text-base font-bold">来週を計画する</h2>
          </div>
          <div className="flex flex-col gap-4 p-5">
            {stats.byGoal.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-muted-foreground text-sm">今週のゴール別ポモドーロ</p>
                <div className="flex flex-wrap gap-2">
                  {stats.byGoal.map((g) => (
                    <span
                      key={g.goalName}
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: g.goalColor ?? "#6B7280" }}
                      />
                      {g.goalName}
                      <span className="text-muted-foreground font-normal">{g.pomodoroCount}回</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
            <p className="text-muted-foreground text-sm">
              レビューの結果をもとに、ダッシュボードで来週のタスクを計画しましょう。
            </p>
            <Link
              href="/dashboard"
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex w-fit items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              ダッシュボードで計画する
              <PiArrowRightBold className="size-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

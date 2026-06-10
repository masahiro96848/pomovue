import { PiArrowRightBold, PiLightbulbFilamentBold } from "react-icons/pi";
import { Link } from "react-router";

import { generateHeadline } from "../../shared/insights";

import type { HeadlineSegment } from "../../shared/insights";

import { DailyPomodoroSection } from "./ui/DailyPomodoroSection";
import { FocusLevelSection } from "./ui/FocusLevelSection";
import { GoalBreakdownSection } from "./ui/GoalBreakdownSection";
import { GrowthRadarSection } from "./ui/GrowthRadarSection";
import { MemoSection } from "./ui/MemoSection";
import { PlanVsActualSection } from "./ui/PlanVsActualSection";
import { TimeOfDaySection } from "./ui/TimeOfDaySection";

import type { components } from "@external/api-client/generated/types";

type WeeklyReview = components["schemas"]["WeeklyReview"];
type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];
type WeekPlanSummary = components["schemas"]["WeekPlanSummary"];

export type ReviewWeekPresenterProps = {
  review: WeeklyReview;
  prevWeekSummary: WeekSummary | null;
  stats: WeekStats | null;
  planSummary: WeekPlanSummary | null;
  weeklyPomodoroGoal: number | null;
  isSavingMemo: boolean;
  onSaveMemo: (memo: string) => void;
};

const HeadlineText = ({ segment }: { segment: HeadlineSegment }) => {
  if (segment.emphasized) {
    return <span className="text-primary font-extrabold">{segment.text}</span>;
  }
  return <span>{segment.text}</span>;
};

export const ReviewWeekPresenter = ({
  review,
  prevWeekSummary,
  stats,
  planSummary,
  weeklyPomodoroGoal,
  isSavingMemo,
  onSaveMemo,
}: ReviewWeekPresenterProps) => (
  <div className="flex flex-col gap-6">
    {stats && (
      <>
        {/* 注目サマリー: 黄色のコールアウトバナー（電球 = 今週の気づき） */}
        <div className="flex items-center gap-3 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3.5 sm:px-5 dark:border-amber-500/30 dark:bg-amber-500/10">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-400">
            <PiLightbulbFilamentBold className="size-5 text-white" />
          </span>
          <p className="text-foreground min-w-0 text-base leading-relaxed font-bold sm:text-lg">
            {generateHeadline(review.summary, prevWeekSummary, stats.byDayOfWeek).map(
              (segment, index) => (
                <HeadlineText key={index} segment={segment} />
              ),
            )}
          </p>
        </div>

        <GrowthRadarSection
          summary={review.summary}
          prevWeekSummary={prevWeekSummary}
          stats={stats}
          planSummary={planSummary}
          weeklyPomodoroGoal={weeklyPomodoroGoal}
        />
      </>
    )}

    <div className="flex flex-col gap-6 lg:flex-row lg:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        {stats && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <DailyPomodoroSection byDayOfWeek={stats.byDayOfWeek} />
              <GoalBreakdownSection byGoal={stats.byGoal} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TimeOfDaySection data={stats.byTimeOfDay} />
              <FocusLevelSection data={stats.byFocusLevel} />
            </div>

            <PlanVsActualSection planSummary={planSummary} />
          </>
        )}
      </div>

      <div className="w-full lg:sticky lg:top-8 lg:w-[400px] lg:shrink-0 lg:self-start">
        <MemoSection
          key={review.weekStartDate}
          initialMemo={review.reflectionNote?.memo ?? ""}
          isSaving={isSavingMemo}
          onSave={onSaveMemo}
        />
      </div>
    </div>

    <div className="flex flex-col items-center gap-3 pb-4">
      <Link
        to="/plan"
        className="group from-primary shadow-primary/30 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r to-orange-400 px-8 py-3.5 text-base font-bold text-white shadow-lg transition-all hover:shadow-xl hover:brightness-105 active:scale-[0.98]"
      >
        来週の計画を立てましょう
        <PiArrowRightBold className="size-4 transition-transform group-hover:translate-x-1" />
      </Link>
      <Link
        to="/insights"
        className="text-muted-foreground hover:text-primary text-[13px] font-semibold transition-colors"
      >
        推移レポート（/insights）で長期の伸びを見る →
      </Link>
    </div>
  </div>
);

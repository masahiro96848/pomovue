import { PiArrowRightBold } from "react-icons/pi";
import { Link } from "react-router";

import { generateHeadline } from "../../shared/insights";

import { DailyPomodoroSection } from "./ui/DailyPomodoroSection";
import { FocusLevelSection } from "./ui/FocusLevelSection";
import { GoalBreakdownSection } from "./ui/GoalBreakdownSection";
import { GrowthRadarSection } from "./ui/GrowthRadarSection";
import { MemoSection } from "./ui/MemoSection";
import { TimeOfDaySection } from "./ui/TimeOfDaySection";

import type { components } from "@external/api-client/generated/types";

type WeeklyReview = components["schemas"]["WeeklyReview"];
type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];

export type ReviewWeekPresenterProps = {
  review: WeeklyReview;
  prevWeekSummary: WeekSummary | null;
  stats: WeekStats | null;
  weeklyPomodoroGoal: number | null;
  isSavingMemo: boolean;
  onSaveMemo: (memo: string) => void;
};

export const ReviewWeekPresenter = ({
  review,
  prevWeekSummary,
  stats,
  weeklyPomodoroGoal,
  isSavingMemo,
  onSaveMemo,
}: ReviewWeekPresenterProps) => (
  <div className="flex flex-col gap-6">
    {stats && (
      <>
        <div className="border-border bg-card border-l-primary rounded-xl border border-l-4 px-5 py-4 text-base font-bold">
          {generateHeadline(review.summary, prevWeekSummary, stats.byDayOfWeek)}
        </div>

        <GrowthRadarSection
          summary={review.summary}
          prevWeekSummary={prevWeekSummary}
          stats={stats}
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

    <div className="flex justify-center pb-4">
      <Link
        to="/plan"
        className="group from-primary shadow-primary/30 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r to-orange-400 px-8 py-3.5 text-base font-bold text-white shadow-lg transition-all hover:shadow-xl hover:brightness-105 active:scale-[0.98]"
      >
        来週の計画を立てましょう
        <PiArrowRightBold className="size-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  </div>
);

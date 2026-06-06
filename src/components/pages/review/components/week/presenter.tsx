import { PiArrowRightBold, PiFireDuotone } from "react-icons/pi";
import { Link } from "react-router";

import { DailyPomodoroSection } from "./ui/DailyPomodoroSection";
import { FocusLevelSection } from "./ui/FocusLevelSection";
import { GoalBreakdownSection } from "./ui/GoalBreakdownSection";
import { InterruptionStatsSection } from "./ui/InterruptionStatsSection";
import { MemoSection } from "./ui/MemoSection";
import { SummaryCards } from "./ui/SummaryCards";
import { TimeOfDaySection } from "./ui/TimeOfDaySection";

import type { components } from "@external/api-client/generated/types";

type WeeklyReview = components["schemas"]["WeeklyReview"];
type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];

export type ReviewWeekPresenterProps = {
  review: WeeklyReview;
  prevWeekSummary: WeekSummary | null;
  stats: WeekStats | null;
  isSavingMemo: boolean;
  onSaveMemo: (memo: string) => void;
};

export const ReviewWeekPresenter = ({
  review,
  prevWeekSummary,
  stats,
  isSavingMemo,
  onSaveMemo,
}: ReviewWeekPresenterProps) => (
  <div className="flex flex-col gap-6">
    {stats && stats.maxStreak > 0 && (
      <div className="border-border/60 bg-card inline-flex w-fit items-center gap-2.5 rounded-full border px-4 py-2">
        <PiFireDuotone className="size-5 text-orange-500" />
        <span className="text-sm">
          今週の最長連続稼働{" "}
          <span className="text-foreground font-bold tabular-nums">{stats.maxStreak} 日</span>
        </span>
      </div>
    )}

    <SummaryCards summary={review.summary} prevWeekSummary={prevWeekSummary} />

    <div className="flex flex-col gap-6 lg:flex-row lg:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        {stats && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <DailyPomodoroSection byDayOfWeek={stats.byDayOfWeek} />
              <GoalBreakdownSection byGoal={stats.byGoal} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FocusLevelSection data={stats.byFocusLevel} />
              <InterruptionStatsSection data={stats.interruptionStats} />
            </div>

            <TimeOfDaySection data={stats.byTimeOfDay} />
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
        to="/tasks"
        className="text-muted-foreground hover:text-primary flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        来週の計画を立てましょう
        <PiArrowRightBold className="size-3.5" />
      </Link>
    </div>
  </div>
);

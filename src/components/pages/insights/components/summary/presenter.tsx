import { GoalInvestmentSection } from "./ui/GoalInvestmentSection";
import { GrowthSummarySection } from "./ui/GrowthSummarySection";
import { MonthlySummaryTable } from "./ui/MonthlySummaryTable";
import { PeriodFilter } from "./ui/PeriodFilter";
import { PlannedRateTrendSection } from "./ui/PlannedRateTrendSection";
import { StreakHero } from "./ui/StreakHero";

import type { components } from "@external/api-client/generated/types";
import type { ReportPeriod } from "../../shared/period";

type InsightsSummary = components["schemas"]["InsightsSummary"];
type WeeklyReport = components["schemas"]["WeeklyReport"];

type Props = {
  data: InsightsSummary;
  report: WeeklyReport | undefined;
  weeklyPomodoroGoal: number | null;
  period: ReportPeriod;
  onChangePeriod: (period: ReportPeriod) => void;
};

export const InsightsSummaryPresenter = ({
  data,
  report,
  weeklyPomodoroGoal,
  period,
  onChangePeriod,
}: Props) => {
  return (
    <div className="flex flex-col gap-6">
      <StreakHero
        currentStreak={data.currentStreak}
        longestStreak={data.longestStreak}
        totalPomodoros={data.totalPomodoros}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-muted-foreground text-sm font-semibold tracking-widest uppercase">
          期間のサマリー
        </h3>
        <PeriodFilter period={period} onChange={onChangePeriod} />
      </div>

      {report && (
        <>
          <GrowthSummarySection weeks={report.weeks} weeklyPomodoroGoal={weeklyPomodoroGoal} />
          <PlannedRateTrendSection weeks={report.weeks} />
          <GoalInvestmentSection goals={report.goals} />
        </>
      )}

      {data.monthlySummary.length > 0 && (
        <div className="bg-card rounded-2xl border p-5 sm:p-6">
          <h3 className="text-foreground mb-4 text-base font-semibold">月別サマリー</h3>
          <MonthlySummaryTable data={data.monthlySummary} />
        </div>
      )}
    </div>
  );
};

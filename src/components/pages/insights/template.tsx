import { memo } from "react";
import { PiChartBarDuotone } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";

import { InsightsSummaryPresenter } from "./components/summary/presenter";

import type { components } from "@external/api-client/generated/types";
import type { ReportPeriod } from "./shared/period";

type InsightsSummary = components["schemas"]["InsightsSummary"];
type WeeklyReport = components["schemas"]["WeeklyReport"];

type Props = {
  data: InsightsSummary | undefined;
  report: WeeklyReport | undefined;
  weeklyPomodoroGoal: number | null;
  period: ReportPeriod;
  onChangePeriod: (period: ReportPeriod) => void;
  isPending: boolean;
  isError: boolean;
};

export const InsightsTemplate = memo(
  ({ data, report, weeklyPomodoroGoal, period, onChangePeriod, isPending, isError }: Props) => {
    const renderBody = () => {
      if (isPending) return <PageLoading />;
      if (isError || !data || data.totalPomodoros === 0) {
        return (
          <EmptyState
            icon={<PiChartBarDuotone className="text-muted-foreground size-6" />}
            title="まだデータがありません"
            description="ポモドーロを記録すると、ここに集中の積み重ねが表示されます。"
          />
        );
      }
      return (
        <InsightsSummaryPresenter
          data={data}
          report={report}
          weeklyPomodoroGoal={weeklyPomodoroGoal}
          period={period}
          onChangePeriod={onChangePeriod}
        />
      );
    };

    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageHeader
          englishLabel="Insights"
          title="推移レポート"
          description="積み重ねを長期で見る。伸びた軸も、伸びしろも。"
        />
        {renderBody()}
      </div>
    );
  },
);

InsightsTemplate.displayName = "InsightsTemplate";

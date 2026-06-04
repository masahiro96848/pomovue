import { memo } from "react";
import { PiChartBarDuotone } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";

import { InsightsSummaryPresenter } from "./components/summary/presenter";

import type { components } from "@external/api-client/generated/types";

type InsightsSummary = components["schemas"]["InsightsSummary"];

type Props = {
  data: InsightsSummary | undefined;
  isPending: boolean;
  isError: boolean;
};

export const InsightsTemplate = memo(({ data, isPending, isError }: Props) => {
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
    return <InsightsSummaryPresenter data={data} />;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader englishLabel="Insights" title="あなたの記録" />
      {renderBody()}
    </div>
  );
});

InsightsTemplate.displayName = "InsightsTemplate";

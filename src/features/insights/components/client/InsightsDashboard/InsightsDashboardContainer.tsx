"use client";

import { InsightsDashboardPresenter } from "./InsightsDashboardPresenter";
import { useGetInsights } from "./useGetInsights";

export function InsightsDashboardContainer() {
  const { data, isLoading } = useGetInsights();

  return <InsightsDashboardPresenter data={data} isLoading={isLoading} />;
}

"use client";

import { InsightsDashboardPresenter } from "./InsightsDashboardPresenter";
import { useGetInsights } from "../../../hooks/query/useGetInsights";

export function InsightsDashboardContainer() {
  const { data, isLoading } = useGetInsights();

  return <InsightsDashboardPresenter data={data} isLoading={isLoading} />;
}

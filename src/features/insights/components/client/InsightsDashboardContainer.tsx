"use client";

import { useGetInsights } from "../../hooks/query/useGetInsights";
import { InsightsDashboardPresenter } from "./InsightsDashboardPresenter";

export function InsightsDashboardContainer() {
  const { data, isLoading } = useGetInsights();

  return <InsightsDashboardPresenter data={data} isLoading={isLoading} />;
}

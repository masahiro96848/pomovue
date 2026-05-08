"use client";

import { useGetInsights } from "../../hooks/query/useGetInsights";
import { InsightsDashboardPresenter } from "./InsightsDashboardPresenter";

export const InsightsDashboardContainer = () => {
  const { data, isLoading } = useGetInsights();

  return <InsightsDashboardPresenter data={data} isLoading={isLoading} />;
};

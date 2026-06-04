import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type InsightsSummary = components["schemas"]["InsightsSummary"];

export const fetchInsights = async (): Promise<InsightsSummary> => {
  const { data, error } = await apiClient.GET("/api/insights");
  if (error) throwApiError(error, "インサイトの取得に失敗しました");
  if (!data) throw new Error("インサイトの取得に失敗しました");
  return data.data;
};

import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type InsightsSummary = components["schemas"]["InsightsSummary"];
type WeeklyReport = components["schemas"]["WeeklyReport"];

export const fetchInsights = async (): Promise<InsightsSummary> => {
  const { data, error } = await apiClient.GET("/api/insights");
  if (error) throwApiError(error, "インサイトの取得に失敗しました");
  if (!data) throw new Error("インサイトの取得に失敗しました");
  return data.data;
};

export const fetchWeeklyReport = async (from: string, to: string): Promise<WeeklyReport> => {
  const { data, error } = await apiClient.GET("/api/insights/weekly-report", {
    params: { query: { from, to } },
  });
  if (error) throwApiError(error, "推移レポートの取得に失敗しました");
  if (!data) throw new Error("推移レポートの取得に失敗しました");
  return data.data;
};

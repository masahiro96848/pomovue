import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type InsightsWeeklyGoal = components["schemas"]["InsightsWeeklyGoal"];

// Today 週間目標バナー用の集計取得（週間目標 + 今週の完了数 + ゴール別内訳）。
export const fetchWeeklyGoal = async (): Promise<InsightsWeeklyGoal> => {
  const { data, error } = await apiClient.GET("/api/insights/weekly-goal");
  if (error) throwApiError(error, "週間目標の取得に失敗しました");
  if (!data) throw new Error("週間目標の取得に失敗しました");
  return data.data;
};

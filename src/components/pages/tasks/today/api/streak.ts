import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type InsightsStreak = components["schemas"]["InsightsStreak"];

// Today カレンダーヘッダーのストリークバッジ用の軽量取得（連続日数 + 週間進捗）。
export const fetchStreak = async (): Promise<InsightsStreak> => {
  const { data, error } = await apiClient.GET("/api/insights/streak");
  if (error) throwApiError(error, "ストリークの取得に失敗しました");
  if (!data) throw new Error("ストリークの取得に失敗しました");
  return data.data;
};

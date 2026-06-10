import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

// カレンダーのタスクチップにゴール色を付けるためのゴール取得（queryKey は goalKeys を共有）。
export const fetchGoals = async (): Promise<Goal[]> => {
  const { data, error } = await apiClient.GET("/api/goals");
  if (error) throwApiError(error, "ゴールの取得に失敗しました");
  if (!data) throw new Error("ゴールの取得に失敗しました");
  return data.data;
};

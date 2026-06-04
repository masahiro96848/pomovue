import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

export const fetchGoal = async (id: string): Promise<Goal> => {
  const { data, error } = await apiClient.GET("/api/goals/{id}", {
    params: { path: { id } },
  });
  if (error) throwApiError(error, "ゴールの取得に失敗しました");
  if (!data) throw new Error("ゴールの取得に失敗しました");
  return data.data;
};

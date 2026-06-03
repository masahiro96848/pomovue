import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];
type GoalCreate = components["schemas"]["GoalCreate"];

export const createGoal = async (input: GoalCreate): Promise<Goal> => {
  const { data, error } = await apiClient.POST("/api/goals", { body: input });
  if (error) throwApiError(error, "ゴールの作成に失敗しました");
  if (!data) throw new Error("ゴールの作成に失敗しました");
  return data.data;
};

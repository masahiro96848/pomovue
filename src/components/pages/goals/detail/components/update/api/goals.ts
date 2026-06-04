import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];
type GoalUpdate = components["schemas"]["GoalUpdate"];

export const updateGoal = async (id: string, input: GoalUpdate): Promise<Goal> => {
  const { data, error } = await apiClient.PATCH("/api/goals/{id}", {
    params: { path: { id } },
    body: input,
  });
  if (error) throwApiError(error, "ゴールの更新に失敗しました");
  if (!data) throw new Error("ゴールの更新に失敗しました");
  return data.data;
};

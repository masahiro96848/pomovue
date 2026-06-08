import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type UpdateWeeklyGoal = components["schemas"]["UpdateWeeklyGoal"];
type WeeklyGoalResult = components["schemas"]["WeeklyGoalResult"];

export const updateWeeklyGoal = async (input: UpdateWeeklyGoal): Promise<WeeklyGoalResult> => {
  const { data, error } = await apiClient.PATCH("/api/settings/weekly-goal", { body: input });
  if (error) throwApiError(error, "週間目標の更新に失敗しました");
  if (!data) throw new Error("週間目標の更新に失敗しました");
  return data.data;
};

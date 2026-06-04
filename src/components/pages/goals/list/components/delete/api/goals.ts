import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

export const deleteGoal = async (id: string): Promise<void> => {
  const { error } = await apiClient.DELETE("/api/goals/{id}", {
    params: { path: { id } },
  });
  if (error) throwApiError(error, "ゴールの削除に失敗しました");
};

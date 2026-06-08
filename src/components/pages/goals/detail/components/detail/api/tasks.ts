import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];

export const fetchGoalTasks = async (goalId: string): Promise<Task[]> => {
  const { data, error } = await apiClient.GET("/api/tasks", {
    params: { query: { goalId } },
  });
  if (error) throwApiError(error, "タスクの取得に失敗しました");
  if (!data) throw new Error("タスクの取得に失敗しました");
  return data.data;
};

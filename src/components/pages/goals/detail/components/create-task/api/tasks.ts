import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];
type TaskCreate = components["schemas"]["TaskCreate"];

export const createTask = async (input: TaskCreate): Promise<Task> => {
  const { data, error } = await apiClient.POST("/api/tasks", { body: input });
  if (error) throwApiError(error, "タスクの作成に失敗しました");
  if (!data) throw new Error("タスクの作成に失敗しました");
  return data.data;
};

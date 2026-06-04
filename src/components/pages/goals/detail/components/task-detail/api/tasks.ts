import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];
type TaskUpdate = components["schemas"]["TaskUpdate"];

export const updateTask = async (id: string, input: TaskUpdate): Promise<Task> => {
  const { data, error } = await apiClient.PATCH("/api/tasks/{id}", {
    params: { path: { id } },
    body: input,
  });
  if (error) throwApiError(error, "タスクの更新に失敗しました");
  if (!data) throw new Error("タスクの更新に失敗しました");
  return data.data;
};

export const deleteTask = async (id: string): Promise<void> => {
  const { error } = await apiClient.DELETE("/api/tasks/{id}", {
    params: { path: { id } },
  });
  if (error) throwApiError(error, "タスクの削除に失敗しました");
};

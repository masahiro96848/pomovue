import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];
type TaskWithStats = components["schemas"]["TaskWithStats"];
type TaskCreate = components["schemas"]["TaskCreate"];
type TaskUpdate = components["schemas"]["TaskUpdate"];

// Today カレンダーの表示範囲（from..to）に限定したタスクを取得する。
// サーバ側で予定（範囲内・全status）+ インボックス todo に絞られ、統計も対象タスクのみ集計される。
export const fetchCalendarTasks = async (from: string, to: string): Promise<TaskWithStats[]> => {
  const { data, error } = await apiClient.GET("/api/tasks/calendar", {
    params: { query: { from, to } },
  });
  if (error) throwApiError(error, "タスクの取得に失敗しました");
  if (!data) throw new Error("タスクの取得に失敗しました");
  return data.data;
};

export const createTask = async (input: TaskCreate): Promise<Task> => {
  const { data, error } = await apiClient.POST("/api/tasks", { body: input });
  if (error) throwApiError(error, "タスクの作成に失敗しました");
  if (!data) throw new Error("タスクの作成に失敗しました");
  return data.data;
};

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

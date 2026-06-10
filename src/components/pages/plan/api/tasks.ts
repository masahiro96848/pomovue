import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];
type TaskWithStats = components["schemas"]["TaskWithStats"];
type TaskUpdate = components["schemas"]["TaskUpdate"];

type ListTasksQuery = {
  goalId?: string;
  status?: components["schemas"]["TaskStatus"];
  overdueBefore?: string;
  scheduled?: "none";
};

// /api/tasks をフィルタ付きで取得する（やり残し / 未計画バックログ用）。
export const fetchTasks = async (query: ListTasksQuery): Promise<TaskWithStats[]> => {
  const { data, error } = await apiClient.GET("/api/tasks", { params: { query } });
  if (error) throwApiError(error, "タスクの取得に失敗しました");
  if (!data) throw new Error("タスクの取得に失敗しました");
  return data.data;
};

// 週グリッド用。from..to の予定タスク + インボックスを取得する（Today と同じエンドポイント）。
export const fetchCalendarTasks = async (from: string, to: string): Promise<TaskWithStats[]> => {
  const { data, error } = await apiClient.GET("/api/tasks/calendar", {
    params: { query: { from, to } },
  });
  if (error) throwApiError(error, "タスクの取得に失敗しました");
  if (!data) throw new Error("タスクの取得に失敗しました");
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

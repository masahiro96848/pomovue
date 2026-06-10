import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type TaskWithStats = components["schemas"]["TaskWithStats"];

// 月グリッド用。可視範囲 from..to の予定タスク + インボックスを取得する（Today と同じエンドポイント）。
export const fetchCalendarTasks = async (from: string, to: string): Promise<TaskWithStats[]> => {
  const { data, error } = await apiClient.GET("/api/tasks/calendar", {
    params: { query: { from, to } },
  });
  if (error) throwApiError(error, "タスクの取得に失敗しました");
  if (!data) throw new Error("タスクの取得に失敗しました");
  return data.data;
};

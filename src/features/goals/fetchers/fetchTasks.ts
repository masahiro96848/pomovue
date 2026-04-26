import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { Task } from "../types/task";

export async function fetchTasks(goalId: string): Promise<Task[]> {
  const response = await fetch(`${API_ROUTES.tasks.list}?goalId=${goalId}`);

  if (!response.ok) {
    await throwApiError(response, "タスクの取得に失敗しました");
  }

  const json = (await response.json()) as { data: Task[] };
  return json.data;
}

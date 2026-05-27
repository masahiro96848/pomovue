import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { KanbanTask } from "../../types/kanban";

export const fetchKanbanTasks = async (
  weekStart: string,
  weekEnd: string,
  today: string,
): Promise<KanbanTask[]> => {
  const params = new URLSearchParams({ weekStart, weekEnd, today });
  const response = await fetch(`${API_ROUTES.tasks.kanban}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "タスクの取得に失敗しました");
  }

  const json = (await response.json()) as { data: KanbanTask[] };
  return json.data;
};

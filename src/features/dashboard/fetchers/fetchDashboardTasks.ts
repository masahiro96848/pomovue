import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { DashboardTask } from "../types/dashboard";

export async function fetchDashboardTasks(
  weekStart: string,
  weekEnd: string,
  today: string,
): Promise<DashboardTask[]> {
  const params = new URLSearchParams({ weekStart, weekEnd, today });
  const response = await fetch(`${API_ROUTES.dashboard.tasks}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "ダッシュボードタスクの取得に失敗しました");
  }

  const json = (await response.json()) as { data: DashboardTask[] };
  return json.data;
}

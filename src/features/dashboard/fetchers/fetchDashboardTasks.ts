import { API_ROUTES } from "@constants/api-routes";

import type { DashboardTask } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchDashboardTasks(
  weekStart: string,
  weekEnd: string,
  today: string,
): Promise<DashboardTask[]> {
  const params = new URLSearchParams({ weekStart, weekEnd, today });
  const response = await fetch(`${API_ROUTES.dashboard.tasks}?${params}`);

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: DashboardTask[] };
  return json.data;
}

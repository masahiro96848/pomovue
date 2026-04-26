import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { Goal } from "../types/goal";

export async function fetchGoals(status?: string): Promise<Goal[]> {
  const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;

  const response = await fetch(url);

  if (!response.ok) {
    await throwApiError(response, "ゴールの取得に失敗しました");
  }

  const json = (await response.json()) as { data: Goal[] };
  return json.data;
}

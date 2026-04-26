import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { Goal } from "../types/goal";

export async function fetchGoal(id: string): Promise<Goal> {
  const response = await fetch(API_ROUTES.goals.detail(id));

  if (!response.ok) {
    await throwApiError(response, "ゴールの取得に失敗しました");
  }

  const json = (await response.json()) as { data: Goal };
  return json.data;
}

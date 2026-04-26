import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { Milestone } from "../types/milestone";

export async function fetchMilestones(goalId: string): Promise<Milestone[]> {
  const response = await fetch(`${API_ROUTES.milestones.list}?goalId=${goalId}`);

  if (!response.ok) {
    await throwApiError(response, "マイルストーンの取得に失敗しました");
  }

  const json = (await response.json()) as { data: Milestone[] };
  return json.data;
}

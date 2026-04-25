import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export async function updateGoal(id: string, input: Record<string, unknown>): Promise<void> {
  const response = await fetch(API_ROUTES.goals.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    await throwApiError(response, "ゴールの更新に失敗しました");
  }
}

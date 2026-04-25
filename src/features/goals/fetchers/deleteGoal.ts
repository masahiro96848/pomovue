import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export async function deleteGoal(id: string): Promise<void> {
  const response = await fetch(API_ROUTES.goals.detail(id), {
    method: "DELETE",
  });

  if (!response.ok) {
    await throwApiError(response, "ゴールの削除に失敗しました");
  }
}

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export async function deleteTask(id: string): Promise<void> {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "DELETE",
  });

  if (!response.ok) {
    await throwApiError(response, "タスクの削除に失敗しました");
  }
}

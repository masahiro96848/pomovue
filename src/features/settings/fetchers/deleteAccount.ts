import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export async function deleteAccount(): Promise<void> {
  const response = await fetch(API_ROUTES.settings.account, {
    method: "DELETE",
  });

  if (!response.ok) {
    await throwApiError(response, "アカウントの削除に失敗しました");
  }
}

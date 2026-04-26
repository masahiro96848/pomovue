import { logoutUser } from "@external/handler/auth/auth.server";

import { handleApiError, successResponse } from "@lib/api-response";

export async function POST() {
  try {
    await logoutUser();
    return successResponse({ message: "ログアウトしました" });
  } catch (error) {
    return handleApiError(error);
  }
}

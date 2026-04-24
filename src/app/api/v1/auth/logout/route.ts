import { handleApiError, successResponse } from "@lib/api-response";
import { logoutUser } from "@lib/auth-server";

export async function POST() {
  try {
    await logoutUser();
    return successResponse({ message: "ログアウトしました" });
  } catch (error) {
    return handleApiError(error);
  }
}

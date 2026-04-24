import { handleApiError, successResponse } from "@lib/api-response";
import { logoutUser } from "@lib/auth";

export async function POST() {
  try {
    await logoutUser();
    return successResponse({ message: "ログアウトしました" });
  } catch (error) {
    return handleApiError(error);
  }
}

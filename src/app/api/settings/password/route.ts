import { changePasswordApiSchema } from "@external/dto/settings/settings.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function PATCH(req: Request) {
  try {
    const { user, supabase } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = changePasswordApiSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    // 現在のパスワードを検証
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: parsed.data.currentPassword,
    });
    if (signInError) {
      return errorResponse("bad_request", "現在のパスワードが正しくありません");
    }

    // 新しいパスワードに更新
    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
    });
    if (updateError) {
      return errorResponse("internal_server_error", "パスワードの変更に失敗しました");
    }

    return successResponse({ message: "パスワードを変更しました" });
  } catch (error) {
    return handleApiError(error);
  }
}

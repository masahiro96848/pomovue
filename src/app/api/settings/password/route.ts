import { createClient } from "@external/client/supabase/server";
import { changePasswordApiSchema } from "@external/dto/settings/settings.dto";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function PATCH(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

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

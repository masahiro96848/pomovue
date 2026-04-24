import { createClient as createAdminClient } from "@supabase/supabase-js";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { prisma } from "@lib/prisma";
import { createClient } from "@lib/supabase/server";

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    // Prisma のデータを削除（CASCADE で関連データも削除される）
    await prisma.user.delete({ where: { id: user.id } });

    // Supabase Auth からユーザーを削除（Service Role Key が必要）
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
    await adminClient.auth.admin.deleteUser(user.id);

    // セッションをサインアウト
    await supabase.auth.signOut();

    return successResponse({ message: "アカウントを削除しました" });
  } catch (error) {
    return handleApiError(error);
  }
}

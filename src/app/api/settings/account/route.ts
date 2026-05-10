import { prisma } from "@external/client/db/prisma";
import { createAdminClient } from "@external/client/supabase/admin";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";

export async function DELETE() {
  try {
    const { user, supabase } = await requireAuth();

    // public.users を論理削除（deletedAt をセット）
    await prisma.user.update({
      where: { id: user.id },
      data: { deletedAt: new Date() },
    });

    // セッションをサインアウト
    await supabase.auth.signOut();

    // auth.users を物理削除（同じメールアドレスでの再登録をブロックするため）
    const adminClient = createAdminClient();
    await adminClient.auth.admin.deleteUser(user.id);

    return successResponse({ message: "アカウントを削除しました" });
  } catch (error) {
    return handleApiError(error);
  }
}

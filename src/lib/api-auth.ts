import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { AppError } from "@lib/errors";

import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * API Route の認証チェック共通ヘルパー。
 * 認証済みユーザーと Supabase クライアントを返す。
 * 未認証または論理削除済みの場合は AppError をスローする。
 */
export async function requireAuth(): Promise<{ user: User; supabase: SupabaseClient }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new AppError("unauthorized", "認証が必要です");
  }

  // 論理削除済みユーザーのアクセスをブロック
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { deletedAt: true },
  });

  if (dbUser?.deletedAt) {
    throw new AppError("unauthorized", "このアカウントは削除されています");
  }

  return { user, supabase };
}

import { createClient } from "@external/client/supabase/server";

import { AppError } from "@lib/errors";

import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * API Route の認証チェック共通ヘルパー。
 * 認証済みユーザーと Supabase クライアントを返す。未認証の場合は AppError をスローする。
 */
export async function requireAuth(): Promise<{ user: User; supabase: SupabaseClient }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new AppError("unauthorized", "認証が必要です");
  }

  return { user, supabase };
}

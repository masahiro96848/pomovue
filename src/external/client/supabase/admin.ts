import { createClient } from "@supabase/supabase-js";

/**
 * Supabase Admin クライアント（service_role キー使用）。
 * ユーザー管理（auth.users の物理削除等）に使用する。
 * API Route のサーバーサイドでのみ使用すること。
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

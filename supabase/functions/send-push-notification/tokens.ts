// deno-lint-ignore-file
// @ts-nocheck
// ────────────────────────────────────────
// FCM トークン取得
//
// スケジュールの fcm_token_id から送信先トークンを決定する。
//   - fcm_token_id がある → 開始デバイスのトークンだけ取得
//   - fcm_token_id が null → ユーザーの全デバイスに送信（フォールバック）
//   - 指定トークンが削除済み → 全デバイスにフォールバック
// ────────────────────────────────────────

/**
 * スケジュールに対応する送信先 FCM トークンを取得する。
 */
export const resolveTargetTokens = async (supabase, schedule) => {
  if (schedule.fcm_token_id) {
    const { data, error } = await supabase
      .from("fcm_tokens")
      .select("token")
      .eq("id", schedule.fcm_token_id);

    if (error) {
      console.error("[send-push-notification] Failed to fetch target token:", error);
    }

    // トークンが見つかればそれだけ返す
    if (data && data.length > 0) {
      return data;
    }

    // 削除済みの場合は全デバイスにフォールバック
    console.log("[send-push-notification] Target token not found, falling back to all devices");
  }

  // fcm_token_id が null または削除済み → 全デバイスに送信
  const { data, error } = await supabase
    .from("fcm_tokens")
    .select("token")
    .eq("user_id", schedule.user_id);

  if (error) {
    console.error(
      `[send-push-notification] Failed to fetch tokens for user ${schedule.user_id}:`,
      error,
    );
  }

  return data || [];
};

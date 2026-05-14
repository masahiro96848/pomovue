// deno-lint-ignore-file
// @ts-nocheck
// ────────────────────────────────────────
// FCM トークン取得
//
// スケジュールの fcm_token_id から送信先トークンを決定する。
// ポモドーロを開始したデバイスにのみ通知を送信する。
//   - fcm_token_id がある → 開始デバイスのトークンを取得
//   - fcm_token_id が null または削除済み → 通知しない
// ────────────────────────────────────────

/**
 * スケジュールに対応する送信先 FCM トークンを取得する。
 * 開始デバイスのトークンのみ返す。特定できない場合は空配列。
 */
export const resolveTargetTokens = async (supabase, schedule) => {
  if (!schedule.fcm_token_id) return [];

  const { data, error } = await supabase
    .from("fcm_tokens")
    .select("token")
    .eq("id", schedule.fcm_token_id);

  if (error) {
    console.error("[send-push-notification] Failed to fetch target token:", error);
  }

  return data && data.length > 0 ? data : [];
};

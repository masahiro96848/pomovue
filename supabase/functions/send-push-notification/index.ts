// deno-lint-ignore-file
// @ts-nocheck
// ────────────────────────────────────────
// Supabase Edge Function: send-push-notification
//
// 役割:
//   サーバーサイド Push 通知の送信 + TimeEntry の自動記録を担当する。
//   Firebase Cloud Messaging（FCM）API を使用して通知を配信する。
//
// 呼び出し元:
//   pg_cron が毎分実行し、この Edge Function を HTTP で呼び出す。
//
// 処理フロー:
//   1. pomodoro_schedules から「通知予定時刻を過ぎた未送信レコード」を取得
//   2. TimeEntry を作成（ユニーク制約で既存があればスキップ）
//   3. ユーザーの全デバイスの FCM トークンを取得
//   4. FCM API で Push 通知を送信（entryId を含む）
//   5. スケジュールの notified フラグを true に更新
//   6. 送信失敗（無効トークン）の FCM トークンを自動削除
//
// 環境変数（Supabase Edge Function Secrets）:
//   - FIREBASE_SERVICE_ACCOUNT_JSON（Firebase サービスアカウント）
//   - SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY（自動注入）
//
// 注意:
//   このファイルは Deno ランタイムで実行される。
//   ファイル名 index.ts は Supabase Edge Functions の必須エントリーポイント。
// ────────────────────────────────────────

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { getAccessToken } from "./auth.ts";
import { sendFcmNotification } from "./fcm.ts";
import { resolveTargetTokens } from "./tokens.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const FIREBASE_SERVICE_ACCOUNT_JSON = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");

/**
 * TimeEntry を作成する（ユニーク制約で既存があればスキップ）。
 * 作成済み or 既存の entryId を返す。
 */
const ensureTimeEntry = async (supabase, schedule) => {
  const { user_id, task_id, session_start, notify_at } = schedule;
  const sessionStartDate = new Date(session_start);
  const notifyAtDate = new Date(notify_at);
  const durationMinutes = Math.round((notifyAtDate.getTime() - sessionStartDate.getTime()) / 60000);

  // upsert with ignoreDuplicates — ユニーク制約違反時は何もしない
  const { data: upserted, error: upsertError } = await supabase
    .from("time_entries")
    .upsert(
      {
        user_id,
        task_id,
        started_at: session_start,
        ended_at: notify_at,
        duration_minutes: durationMinutes,
        focus_level: null,
        session_type: "pomodoro",
        completed: true,
      },
      { onConflict: "user_id,task_id,started_at", ignoreDuplicates: true },
    )
    .select("id")
    .single();

  if (upsertError) {
    console.error("[ensureTimeEntry] upsert failed:", upsertError);
  }

  if (upserted) return upserted.id;

  // ignoreDuplicates で既存がある場合 data が null → SELECT で取得
  const { data: existing, error: selectError } = await supabase
    .from("time_entries")
    .select("id")
    .eq("user_id", user_id)
    .eq("task_id", task_id)
    .eq("started_at", session_start)
    .limit(1)
    .single();

  if (selectError) {
    console.error("[ensureTimeEntry] select fallback failed:", selectError);
  }

  return existing?.id ?? null;
};

Deno.serve(async (req) => {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  if (!FIREBASE_SERVICE_ACCOUNT_JSON) {
    console.error("[send-push-notification] FIREBASE_SERVICE_ACCOUNT_JSON not set");
    return new Response(JSON.stringify({ error: "FIREBASE_SERVICE_ACCOUNT_JSON not set" }), {
      status: 500,
    });
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(FIREBASE_SERVICE_ACCOUNT_JSON);
  } catch (err) {
    console.error("[send-push-notification] Invalid FIREBASE_SERVICE_ACCOUNT_JSON:", err.message);
    return new Response(JSON.stringify({ error: "Invalid service account JSON" }), { status: 500 });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    // 未通知 & 通知予定時刻を過ぎたスケジュールを取得
    const { data: schedules, error: schedulesError } = await supabase
      .from("pomodoro_schedules")
      .select("id, user_id, task_id, fcm_token_id, session_start, notify_at")
      .eq("notified", false)
      .lte("notify_at", new Date().toISOString())
      .limit(50);

    if (schedulesError) {
      console.error("[send-push-notification] Failed to fetch schedules:", schedulesError);
      return new Response(JSON.stringify({ error: schedulesError.message }), { status: 500 });
    }

    if (!schedules || schedules.length === 0) {
      return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
    }

    console.log(`[send-push-notification] Processing ${schedules.length} schedule(s)`);

    // Google OAuth2 アクセストークンを取得
    let accessToken;
    try {
      accessToken = await getAccessToken(serviceAccount);
    } catch (err) {
      console.error("[send-push-notification] Failed to get access token:", err.message);
      return new Response(JSON.stringify({ error: `Auth failed: ${err.message}` }), {
        status: 500,
      });
    }

    let sentCount = 0;
    const expiredTokens = [];

    for (const schedule of schedules) {
      // TimeEntry をサーバーサイドで作成（既存ならスキップ）
      const entryId = await ensureTimeEntry(supabase, schedule);

      if (!entryId) {
        console.warn(`[send-push-notification] entryId is null for schedule ${schedule.id}`);
      }

      const tokens = await resolveTargetTokens(supabase, schedule);

      if (tokens.length === 0) {
        await supabase
          .from("pomodoro_schedules")
          .update({ notified: true })
          .eq("id", schedule.id);
        continue;
      }

      for (const { token } of tokens) {
        const result = await sendFcmNotification(
          serviceAccount.project_id,
          accessToken,
          token,
          "ポモドーロ完了！",
          "お疲れさまでした。集中度を記録しましょう。",
          schedule.task_id,
          schedule.session_start,
          entryId,
        );

        if (result.success) {
          sentCount++;
        } else if (
          result.error?.code === 404 ||
          result.error?.code === 410 ||
          result.error?.details?.some((d) => d.errorCode === "UNREGISTERED")
        ) {
          console.log("[send-push-notification] Expired token detected, will remove");
          expiredTokens.push(token);
        } else {
          console.error(
            `[send-push-notification] FCM send failed (${result.statusCode}):`,
            JSON.stringify(result.error),
          );
        }
      }

      // スケジュールを通知済みに更新
      await supabase
        .from("pomodoro_schedules")
        .update({ notified: true })
        .eq("id", schedule.id);
    }

    // 無効なトークンを削除
    for (const token of expiredTokens) {
      await supabase.from("fcm_tokens").delete().eq("token", token);
    }

    console.log(
      `[send-push-notification] Done: sent=${sentCount}, expired=${expiredTokens.length}`,
    );

    return new Response(JSON.stringify({ sent: sentCount, expired: expiredTokens.length }), {
      status: 200,
    });
  } catch (err) {
    console.error("[send-push-notification] Unexpected error:", err.message, err.stack);
    return new Response(JSON.stringify({ error: `Unexpected: ${err.message}` }), { status: 500 });
  }
});

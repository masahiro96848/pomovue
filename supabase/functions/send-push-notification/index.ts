// deno-lint-ignore-file
// @ts-nocheck
// ────────────────────────────────────────
// Supabase Edge Function: send-push-notification
//
// 役割:
//   サーバーサイド Push 通知の送信を担当する。
//   Firebase Cloud Messaging（FCM）API を使用して通知を配信する。
//
// 呼び出し元:
//   pg_cron が毎分実行し、この Edge Function を HTTP で呼び出す。
//
// 処理フロー:
//   1. pomodoro_schedules から「通知予定時刻を過ぎた未送信レコード」を取得
//   2. 該当ユーザーの fcm_tokens（FCM トークン）を取得
//   3. FCM API で Push 通知を送信
//   4. スケジュールの notified フラグを true に更新
//   5. 送信失敗（無効トークン）の FCM トークンを自動削除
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

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const FIREBASE_SERVICE_ACCOUNT_JSON = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");

// ── Google OAuth2 アクセストークン取得 ──

const base64UrlEncode = (data) => {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const getAccessToken = async (serviceAccount) => {
  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("Service account missing client_email or private_key");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };

  const unsignedToken = `${base64UrlEncode(header)}.${base64UrlEncode(payload)}`;

  // PEM → DER 形式に変換して秘密鍵をインポート
  let privateKey;
  try {
    const pemContent = serviceAccount.private_key
      .replace(/-----BEGIN PRIVATE KEY-----/g, "")
      .replace(/-----END PRIVATE KEY-----/g, "")
      .replace(/\n/g, "");
    const binaryDer = Uint8Array.from(atob(pemContent), (c) => c.charCodeAt(0));

    privateKey = await crypto.subtle.importKey(
      "pkcs8",
      binaryDer,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
  } catch (err) {
    throw new Error(`Failed to import private key: ${err.message}`);
  }

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(unsignedToken),
  );

  let signatureBinary = "";
  for (const byte of new Uint8Array(signature)) {
    signatureBinary += String.fromCharCode(byte);
  }
  const signatureBase64Url = btoa(signatureBinary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const jwt = `${unsignedToken}.${signatureBase64Url}`;

  // JWT でアクセストークンを取得
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error(
      `OAuth token request failed (${tokenResponse.status}): ${JSON.stringify(tokenData)}`,
    );
  }

  return tokenData.access_token;
};

// ── FCM 送信 ──

const sendFcmNotification = async (projectId, accessToken, fcmToken, title, body) => {
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token: fcmToken,
          notification: { title, body },
          webpush: {
            notification: {
              icon: "/images/icon.svg",
              badge: "/images/icon.svg",
              tag: "pomovue-timer",
              renotify: true,
            },
          },
        },
      }),
    },
  );

  const result = await response.json();
  return {
    success: response.ok,
    statusCode: response.status,
    error: result.error,
  };
};

// ── メインハンドラ ──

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
      .select("id, user_id, task_id")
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
    const failedCount = 0;
    const expiredTokens = [];

    for (const schedule of schedules) {
      // ユーザーの FCM トークンを取得
      const { data: tokens, error: tokensError } = await supabase
        .from("fcm_tokens")
        .select("token")
        .eq("user_id", schedule.user_id);

      if (tokensError) {
        console.error(
          `[send-push-notification] Failed to fetch tokens for user ${schedule.user_id}:`,
          tokensError,
        );
      }

      if (!tokens || tokens.length === 0) {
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
        );

        if (result.success) {
          sentCount++;
        } else if (
          result.error?.code === 404 ||
          result.error?.code === 410 ||
          result.error?.details?.some((d) => d.errorCode === "UNREGISTERED")
        ) {
          console.log(`[send-push-notification] Expired token detected, will remove`);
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

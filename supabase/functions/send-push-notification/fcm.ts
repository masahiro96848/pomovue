// deno-lint-ignore-file
// @ts-nocheck
// ────────────────────────────────────────
// FCM 送信
//
// Firebase Cloud Messaging API v1 を使用して
// 指定トークンに Push 通知を送信する。
// ────────────────────────────────────────

export const sendFcmNotification = async (projectId, accessToken, fcmToken, title, body, taskId, sessionStart, entryId) => {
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
          data: {
            title,
            body,
            taskId: taskId ?? "",
            sessionStart: sessionStart ?? "",
            entryId: entryId ?? "",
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

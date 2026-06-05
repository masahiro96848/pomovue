import type { FcmPushPayload, FcmSendResult } from "./types";

// FCM HTTP v1 API で 1 トークンに data-only メッセージを送信する。
// notification ペイロードは使わず、Service Worker の onBackgroundMessage が
// payload.data.* を見て表示を制御する（OS の自動表示を避ける）。
export const sendFcm = async (
  accessToken: string,
  projectId: string,
  token: string,
  payload: FcmPushPayload,
): Promise<FcmSendResult> => {
  const data: Record<string, string> = {
    title: payload.title,
    body: payload.body,
    taskId: payload.taskId,
    sessionStart: payload.sessionStart,
  };
  if (payload.entryId) data.entryId = payload.entryId;

  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message: { token, data } }),
  });

  if (res.ok) return { ok: true, unregistered: false };

  // 404 NOT_FOUND / 410 GONE は失効トークン。呼び出し側で fcm_tokens から削除する。
  const unregistered = res.status === 404 || res.status === 410;
  return { ok: false, unregistered };
};

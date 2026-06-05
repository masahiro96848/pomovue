import { getToken } from "firebase/messaging";

import { apiClient } from "@external/api-client/client";
import { getFirebaseMessaging } from "@external/client/firebase/config";

// ────────────────────────────────────────
// FCM トークン登録ヘルパー
//
// Firebase Cloud Messaging のトークンを取得し、
// サーバーに保存する。
// ────────────────────────────────────────

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY ?? "";

/**
 * FCM トークンを取得してサーバーに保存する。
 * @returns 保存された FCM トークンの DB ID（失敗時は null）
 */
export const registerPushSubscription = async (): Promise<string | null> => {
  if (!VAPID_KEY) return null;

  const isNotificationGranted =
    typeof Notification !== "undefined" && Notification.permission === "granted";
  if (!isNotificationGranted) return null;

  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;

    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    if (!registration) return null;

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    if (!token) return null;

    const { data, error } = await apiClient.POST("/api/push-subscriptions", {
      body: { token, userAgent: navigator.userAgent.slice(0, 500) },
    });
    if (error || !data) return null;

    return data.data.id ?? null;
  } catch {
    return null;
  }
};

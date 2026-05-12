import { getToken } from "firebase/messaging";

import { API_ROUTES } from "@constants/api-routes";
import { getFirebaseMessaging } from "@external/client/firebase/config";

// ────────────────────────────────────────
// FCM トークン登録ヘルパー
//
// Firebase Cloud Messaging のトークンを取得し、
// サーバーに保存する。
// ────────────────────────────────────────

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "";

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

    const response = await fetch(API_ROUTES.pushSubscriptions.root, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        userAgent: navigator.userAgent.slice(0, 500),
      }),
    });

    if (!response.ok) return null;

    const result: { data?: { id?: string } } = await response.json();
    return result.data?.id ?? null;
  } catch {
    return null;
  }
};

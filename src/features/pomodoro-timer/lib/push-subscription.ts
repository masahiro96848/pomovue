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
 * @returns 成功した場合 true
 */
export const registerPushSubscription = async (): Promise<boolean> => {
  if (!VAPID_KEY) return false;

  const isNotificationGranted =
    typeof Notification !== "undefined" && Notification.permission === "granted";
  if (!isNotificationGranted) return false;

  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return false;

    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    if (!registration) return false;

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    if (!token) return false;

    const response = await fetch(API_ROUTES.pushSubscriptions.root, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        userAgent: navigator.userAgent.slice(0, 500),
      }),
    });

    return response.ok;
  } catch {
    return false;
  }
};

import { useEffect } from "react";

/**
 * Service Worker を登録し、Firebase Config を送信する。
 * 認証済みレイアウトで1回だけ呼び出す。
 */
export const useServiceWorker = (): void => {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const firebaseConfig = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };
    // Firebase 未設定（env 空）のときは空 config を送らない（SW の initializeApp 失敗を防ぐ）。
    if (!firebaseConfig.projectId) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        const sw = registration.active ?? registration.installing ?? registration.waiting;
        if (!sw) return;

        const sendConfig = (): void => {
          sw.postMessage({ type: "FIREBASE_CONFIG", config: firebaseConfig });
        };

        if (sw.state === "activated") {
          sendConfig();
        } else {
          sw.addEventListener("statechange", () => {
            if (sw.state === "activated") {
              sendConfig();
            }
          });
        }
      })
      .catch(() => {
        // SW 登録失敗は致命的ではないので無視
      });
  }, []);
};

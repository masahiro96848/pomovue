"use client";

import { useEffect } from "react";

/**
 * Service Worker を登録し、Firebase Config を送信する。
 * 認証済みレイアウトで1回だけ呼び出す。
 */
export const useServiceWorker = (): void => {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        const sw = registration.active ?? registration.installing ?? registration.waiting;
        if (!sw) return;

        const sendConfig = (): void => {
          sw.postMessage({
            type: "FIREBASE_CONFIG",
            config: {
              apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
              authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
              projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
              storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
              messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
              appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
            },
          });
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

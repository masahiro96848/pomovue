"use client";

import { useEffect } from "react";

/**
 * Service Worker を登録する。
 * 認証済みレイアウトで1回だけ呼び出す。
 */
export const useServiceWorker = (): void => {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // SW 登録失敗は致命的ではないので無視
    });
  }, []);
};

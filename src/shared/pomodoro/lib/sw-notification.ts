// ────────────────────────────────────────
// Service Worker 即時通知ヘルパー
//
// タイマーゼロ到達時に SW 経由で即時通知を表示する。
// SW 未対応ブラウザでは false を返し、呼び出し側がフォールバックする。
// ────────────────────────────────────────

const getController = (): ServiceWorker | null => {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.controller;
};

/**
 * SW 経由で即時通知を表示する。
 * @param title 通知タイトル
 * @param body 通知本文
 * @returns SW が利用可能で通知を送信できた場合 true
 */
export const showSwNotification = (title: string, body: string): boolean => {
  const controller = getController();
  if (!controller) return false;

  controller.postMessage({
    type: "SCHEDULE_NOTIFICATION",
    payload: { title, body },
  });
  return true;
};

// ────────────────────────────────────────
// Service Worker 通知ヘルパー
//
// SW に通知の予約・キャンセルを指示する。
// SW 未対応ブラウザでは何もしない。
// ────────────────────────────────────────

const getController = (): ServiceWorker | null => {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.controller;
};

/**
 * SW に通知を予約する。
 * @param title 通知タイトル
 * @param body 通知本文
 * @param delayMs 通知までの遅延（ミリ秒）
 */
export const scheduleSwNotification = (title: string, body: string, delayMs: number): boolean => {
  const controller = getController();
  if (!controller) return false;

  controller.postMessage({
    type: "SCHEDULE_NOTIFICATION",
    payload: {
      title,
      body,
      notifyAt: Date.now() + delayMs,
    },
  });
  return true;
};

/**
 * SW の予約済み通知をキャンセルする。
 */
export const cancelSwNotification = (): void => {
  const controller = getController();
  if (!controller) return;

  controller.postMessage({ type: "CANCEL_NOTIFICATION" });
};

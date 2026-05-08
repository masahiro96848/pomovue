// ────────────────────────────────────────
// Pomovue Service Worker
//
// ポモドーロタイマーの通知を一元管理する。
// タブとは独立したスレッドで動作するため、
// バックグラウンドタブやフルスクリーン中でも通知を表示できる。
// ────────────────────────────────────────

/** @type {number | null} */
let notificationTimerId = null;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// ── メッセージハンドラ ──

self.addEventListener("message", (event) => {
  const { type, payload } = event.data;

  switch (type) {
    case "SCHEDULE_NOTIFICATION": {
      // 既存の予約をキャンセルしてから新規予約
      if (notificationTimerId !== null) {
        clearTimeout(notificationTimerId);
      }

      const delayMs = payload.notifyAt - Date.now();
      if (delayMs <= 0) {
        showNotification(payload.title, payload.body);
        return;
      }

      notificationTimerId = setTimeout(() => {
        showNotification(payload.title, payload.body);
        notificationTimerId = null;
      }, delayMs);
      break;
    }

    case "CANCEL_NOTIFICATION": {
      if (notificationTimerId !== null) {
        clearTimeout(notificationTimerId);
        notificationTimerId = null;
      }
      break;
    }
  }
});

// ── 通知表示 ──

function showNotification(title, body) {
  self.registration.showNotification(title, {
    body,
    icon: "/images/icon.svg",
    badge: "/images/icon.svg",
    tag: "pomovue-timer",
    renotify: true,
  });
}

// ── 通知クリック ──

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      // 既存のウィンドウがあればフォーカス
      for (const client of clients) {
        if (client.url.includes(self.location.origin)) {
          return client.focus();
        }
      }
      // なければ新しいウィンドウを開く
      return self.clients.openWindow("/tasks");
    }),
  );
});

// ── Push イベント（Phase 3 用の空ハンドラ） ──

self.addEventListener("push", (event) => {
  if (!event.data) return;

  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title || "Pomovue", {
      body: data.body || "",
      icon: "/images/icon.svg",
      badge: "/images/icon.svg",
      tag: "pomovue-push",
    }),
  );
});

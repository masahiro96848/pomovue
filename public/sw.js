// ────────────────────────────────────────
// Pomovue Service Worker
//
// 役割:
//   1. Phase 1: タイマー完了の即時通知（SW setTimeout）
//   2. Phase 3: FCM Push 通知の受信・表示
//
// FCM は firebase-messaging-sw.js を探すが、
// useServiceWorker で sw.js を登録しているため、
// SW 内で Firebase を初期化して対応する。
// ────────────────────────────────────────

// ── Firebase SDK（SW 用） ──
importScripts("https://www.gstatic.com/firebasejs/11.8.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.8.1/firebase-messaging-compat.js");

// ── Firebase 初期化 ──
// SW 内では process.env が使えないため、
// メインスレッドから postMessage で設定を受け取る
let firebaseInitialized = false;

self.addEventListener("message", (event) => {
  if (event.data?.type === "FIREBASE_CONFIG" && !firebaseInitialized) {
    firebase.initializeApp(event.data.config);
    const messaging = firebase.messaging();

    // バックグラウンドメッセージ受信（data-only message のみ対応）
    messaging.onBackgroundMessage((payload) => {
      const title = payload.data?.title || "Pomovue";
      const body = payload.data?.body || "";
      const taskId = payload.data?.taskId || "";
      const sessionStart = payload.data?.sessionStart || "";
      const entryId = payload.data?.entryId || "";

      self.registration.showNotification(title, {
        body,
        icon: "/images/icon.svg",
        badge: "/images/icon.svg",
        tag: "pomovue-timer",
        renotify: false,
        data: { taskId, sessionStart, entryId },
      });
    });

    firebaseInitialized = true;
  }
});

// ── タイマー完了の即時通知 ──
// タブがアクティブな場合にフロントエンドから delay=0 で呼ばれる。
// バックグラウンド・スマホスリープ時の通知は FCM Push が担当する。

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const { type, payload } = event.data;

  if (type === "SCHEDULE_NOTIFICATION") {
    showNotification(payload.title, payload.body);
  }
});

function showNotification(title, body) {
  self.registration.showNotification(title, {
    body,
    icon: "/images/icon.svg",
    badge: "/images/icon.svg",
    tag: "pomovue-timer",
    renotify: false,
  });
}

// ── 通知クリック ──

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const { taskId, sessionStart, entryId } = event.notification.data || {};
  const params = new URLSearchParams();
  if (entryId) params.set("pomodoroEntryId", entryId);
  if (taskId) params.set("pomodoroTaskId", taskId);
  if (sessionStart) params.set("pomodoroSessionStart", sessionStart);
  const query = params.toString();
  const targetUrl = query ? `/tasks?${query}` : "/tasks";

  // iOS PWA では client.navigate() が効かないケースがあるため、
  // postMessage でもデータを送り、React 側でフォールバック処理する
  const recoveryMessage = entryId
    ? { type: "POMODORO_RECOVERY", entryId, taskId, sessionStart }
    : null;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(self.location.origin)) {
          if (recoveryMessage) {
            client.postMessage(recoveryMessage);
          }
          if ("navigate" in client) {
            return client.navigate(targetUrl).then((c) => c?.focus());
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});

// ── FCM Push イベント（フォールバック） ──
// onBackgroundMessage で処理できない場合のフォールバック

self.addEventListener("push", (event) => {
  // Firebase SDK 初期化済みなら onBackgroundMessage が処理するためスキップ
  if (firebaseInitialized) return;
  if (!event.data) return;

  try {
    const data = event.data.json();
    const title = data.data?.title || "Pomovue";
    const body = data.data?.body || "";
    const taskId = data.data?.taskId || "";
    const sessionStart = data.data?.sessionStart || "";
    const entryId = data.data?.entryId || "";

    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: "/images/icon.svg",
        badge: "/images/icon.svg",
        tag: "pomovue-timer",
        renotify: false,
        data: { taskId, sessionStart, entryId },
      }),
    );
  } catch {
    // パースに失敗した場合は無視
  }
});

「ブラウザを閉じても通知が届く — その仕組み、ちゃんと理解していますか？」

ポモドーロタイマー「Pomovue」を作っていたとき、最初に実装した通知はシンプルな `new Notification()` でした。タブが開いていれば快適に動く。でも「スマホでブラウザを閉じたまま仕事に集中したい」という要件が出てきた瞬間、それでは全く足りないことに気づきます。

本記事では、Pomovue の通知機能が Notification API → Service Worker → FCM Push という 3 つのレイヤーを経て進化していった経緯と、実装上の判断ポイントをコードとともに解説します。タイマーの全体像については [zenn-article-04](./zenn-article-04.md) を、`void promise` パターンの詳細は [zenn-article-05](./zenn-article-05.md) を参照してください。

---

## 3つの通知レイヤーの比較

まず全体像を整理します。Pomovue では以下の 3 つの通知レイヤーを組み合わせています。

| レイヤー | 技術 | 動作条件 | 主な用途 |
|---|---|---|---|
| Phase 1 | Notification API | タブがアクティブ | フォールバック通知 |
| Phase 2 | Service Worker | ブラウザが起動中 | タブ非アクティブ時の即時通知 |
| Phase 3 | FCM Push | ブラウザが閉じていても可 | バックグラウンド・スリープ時の確実な通知 |

SW（Service Worker）が使えればタブを閉じても通知できます。しかし **ブラウザ自体** が落ちていると SW も動きません。そこで FCM（Firebase Cloud Messaging）による Push 通知が必要になります。

:::message
Push 通知はブラウザが閉じていても OS レベルで受信できます。ただしユーザーが通知を許可していることと、FCM トークンが有効であることが前提です。
:::

---

## Phase 1: Notification API

### 権限リクエストのタイミング

通知権限を「アプリ起動直後に要求する」実装をよく見かけますが、これはユーザー体験を損ないます。Pomovue では **ユーザーが通知設定を ON にした瞬間** にのみ権限を要求します。

```typescript
// src/features/pomodoro-timer/hooks/useNotificationSettings.ts

const STORAGE_KEY_NOTIFICATION = "pomovue:notification:enabled";
const STORAGE_KEY_SOUND = "pomovue:notification:sound";

const setNotificationEnabled = useCallback((enabled: boolean) => {
  setNotificationEnabledState(enabled);
  localStorage.setItem(STORAGE_KEY_NOTIFICATION, String(enabled));

  const needsPermissionRequest =
    enabled && typeof Notification !== "undefined" && Notification.permission === "default";
  if (needsPermissionRequest) {
    Notification.requestPermission().then((perm) => {
      setBrowserPermission(perm);
    });
  }
}, []);
```

`Notification.permission === "default"` のときだけリクエストを送ることで、すでに許可済み・拒否済みの状態を上書きしません。

### 設定の永続化

ON/OFF の状態は `localStorage` に保存し、ページリロード後も設定が維持されます。

```typescript
// src/features/pomodoro-timer/hooks/useNotificationSettings.ts

const readBoolean = (key: string, defaultValue: boolean): boolean => {
  if (typeof window === "undefined") return defaultValue;
  const stored = localStorage.getItem(key);
  if (stored === null) return defaultValue;
  return stored === "true";
};

const [notificationEnabled, setNotificationEnabledState] = useState<boolean>(() =>
  readBoolean(STORAGE_KEY_NOTIFICATION, true),
);
```

`useState` の初期化関数として `readBoolean` を渡すことで、SSR 時（`typeof window === "undefined"`）に安全にフォールバックします。

### 返却される型

```typescript
// src/features/pomodoro-timer/hooks/useNotificationSettings.ts

type NotificationSettings = {
  notificationEnabled: boolean;
  soundEnabled: boolean;
  browserPermission: NotificationPermission | "unsupported";
  setNotificationEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  requestPermission: () => Promise<void>;
};
```

`browserPermission` に `"unsupported"` を加えた独自のユニオン型を使っています。`typeof Notification === "undefined"` のブラウザ（一部の iOS WebView 等）でも安全に扱えます。

### Phase 1 の限界

Notification API はシンプルですが、**タブが閉じられると通知できません**。ユーザーが別のアプリに切り替えたり、タブをスリープさせた場合に通知が届かないケースが発生します。

---

## Phase 2: Service Worker 経由の即時通知

### SW との postMessage 通信

タイマーゼロ到達時、フロントエンドは SW に `postMessage` でメッセージを送ります。

```typescript
// src/features/pomodoro-timer/lib/sw-notification.ts

const getController = (): ServiceWorker | null => {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.controller;
};

export const showSwNotification = (title: string, body: string): boolean => {
  const controller = getController();
  if (!controller) return false;

  controller.postMessage({
    type: "SCHEDULE_NOTIFICATION",
    payload: { title, body },
  });
  return true;
};
```

`navigator.serviceWorker.controller` が `null` のとき（SW 未登録・未アクティブ）は `false` を返し、呼び出し側がフォールバックします。

### SW 側での通知表示

SW は `message` イベントを受け取り、`registration.showNotification()` で通知を表示します。

```javascript
// public/sw.js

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
    renotify: true,
  });
}
```

`tag: "pomovue-timer"` と `renotify: true` の組み合わせが重要で、**同じ `tag` の通知は上書き**されます。タイマーが連続して完了しても通知が積み重なりません（詳細は後述）。

### フォールバック付きの通知発火

`usePomodoroNotification` フックが SW 通知とフォールバックを統合します。

```typescript
// src/features/pomodoro-timer/hooks/provider/usePomodoroNotification.ts

const fireNotification = useCallback(
  (type: NotificationType) => {
    const config = NOTIFICATION_CONFIG[type];

    if (isDesktopNotificationPermitted(notificationEnabled)) {
      // SW 経由で通知を試み、失敗時はフォールバック
      const isHandledByServiceWorker = showSwNotification(config.title, config.body);
      if (!isHandledByServiceWorker) {
        const notification = new Notification(config.title, {
          body: config.body,
          icon: "/images/icon.svg",
        });
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      }
    }

    if (soundEnabled) {
      const audio = new Audio("/sounds/complete.wav");
      audio.play().catch(() => {
        // Autoplay制限でブロックされた場合は無視
      });
    }
  },
  [notificationEnabled, soundEnabled],
);
```

通知の種別は定数で管理されています。

```typescript
// src/features/pomodoro-timer/constants/notification.ts

export const NOTIFICATION_TYPE = {
  WORKING_COMPLETE: "working_complete",
  BREAK_COMPLETE: "break_complete",
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export const NOTIFICATION_CONFIG: Record<NotificationType, { title: string; body: string }> = {
  [NOTIFICATION_TYPE.WORKING_COMPLETE]: {
    title: "ポモドーロ完了！",
    body: "お疲れさまでした。集中度を記録しましょう。",
  },
  [NOTIFICATION_TYPE.BREAK_COMPLETE]: {
    title: "休憩終了！",
    body: "次のポモドーロを始めましょう。",
  },
};
```

### SW の登録と Firebase Config の送信

SW は認証済みレイアウトで一度だけ登録されます。SW 内では `process.env` が使えないため、メインスレッドから `postMessage` で Firebase の設定を送信します。

```typescript
// src/shared/hooks/useServiceWorker.ts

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
              // ... 省略 ...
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
```

### Phase 2 の限界

SW 経由の通知はタブが閉じていても機能しますが、**ブラウザ自体が終了していると SW は動きません**。モバイルブラウザがバックグラウンドでキルされる場合も同様です。

---

## Phase 3: FCM Push 通知

### アーキテクチャ全体図

```
[フロントエンド]
  タイマー開始
    ↓ POST /api/pomodoro-schedules { taskId, notifyAt }
[Next.js API Route]
    ↓ PomodoroSchedule レコード作成
[Supabase PostgreSQL]
    ↓ pg_cron が notifyAt を過ぎたレコードを検出
[pg_cron / DB関数]
    ↓ FCM HTTP v1 API へリクエスト（JWT 認証）
[Firebase Cloud Messaging]
    ↓ Push メッセージ配信
[ブラウザ / SW]
  通知表示
```

pg_cron がサーバー側でスケジューリングを担うため、アプリサーバーを常時起動させる必要がありません。

### FCM トークン管理

FCM Push を受信するには、ブラウザごとに一意の FCM トークンが必要です。トークンの取得と登録は `registerPushSubscription` が担います。

```typescript
// src/features/pomodoro-timer/lib/push-subscription.ts

import { getToken } from "firebase/messaging";
import { API_ROUTES } from "@constants/api-routes";
import { getFirebaseMessaging } from "@external/client/firebase/config";

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "";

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
```

`getToken` に `serviceWorkerRegistration` を渡すことで、`firebase-messaging-sw.js` とは別の `sw.js` を FCM の SW として使用します。

### Firebase クライアントの初期化

```typescript
// src/external/client/firebase/config.ts

export const getFirebaseMessaging = async (): Promise<Messaging | null> => {
  if (messaging) return messaging;

  const supported = await isSupported();
  if (!supported) return null;

  messaging = getMessaging(getFirebaseApp());
  return messaging;
};
```

`isSupported()` で FCM 非対応ブラウザ（Safari の古いバージョン等）を事前にフィルタリングします。

### トークンのサーバー保存（upsert）

同一ユーザーが複数デバイスでログインするケースに対応するため、`userId + token` の複合ユニークキーで upsert します。

```typescript
// src/app/api/push-subscriptions/route.ts

const fcmToken = await prisma.fcmToken.upsert({
  where: {
    userId_token: { userId: user.id, token },
  },
  update: { userAgent },
  create: {
    userId: user.id,
    token,
    userAgent,
  },
});
```

DTO の型定義は Zod で管理します。

```typescript
// src/external/dto/push-subscription/push-subscription.dto.ts

export const createFcmTokenSchema = z.object({
  token: z.string().min(1, "トークンは必須です"),
  userAgent: z.string().max(500).optional().default(""),
});

export type CreateFcmTokenInput = z.infer<typeof createFcmTokenSchema>;

export const deleteFcmTokenSchema = z.object({
  token: z.string().min(1, "トークンは必須です"),
});

export type DeleteFcmTokenInput = z.infer<typeof deleteFcmTokenSchema>;
```

### スケジュール登録と削除

タイマー開始時にサーバーへ `notifyAt`（通知予定時刻）を送ります。

```typescript
// src/features/pomodoro-timer/lib/pomodoro-schedule.ts

export const createPomodoroSchedule = async (
  taskId: string,
  notifyAt: string,
): Promise<boolean> => {
  try {
    const response = await fetch(API_ROUTES.pomodoroSchedules.root, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, notifyAt }),
    });
    return response.ok;
  } catch {
    return false;
  }
};

export const deletePomodoroSchedule = async (): Promise<boolean> => {
  try {
    const response = await fetch(API_ROUTES.pomodoroSchedules.root, {
      method: "DELETE",
    });
    return response.ok;
  } catch {
    return false;
  }
};
```

サーバー側では、タイマー開始ごとに **既存の未通知スケジュールを削除してから新規作成** します。

```typescript
// src/app/api/pomodoro-schedules/route.ts

// 既存の未通知スケジュールを削除してから新規作成
await prisma.pomodoroSchedule.deleteMany({
  where: { userId: user.id, notified: false },
});

const schedule = await prisma.pomodoroSchedule.create({
  data: {
    userId: user.id,
    taskId,
    notifyAt: new Date(notifyAt),
  },
});
```

DTO のバリデーションも Zod で行います。

```typescript
// src/external/dto/pomodoro-schedule/pomodoro-schedule.dto.ts

export const createPomodoroScheduleSchema = z.object({
  taskId: z.string().uuid("タスクを選択してください"),
  notifyAt: z.string().datetime(),
});

export type CreatePomodoroScheduleInput = z.infer<typeof createPomodoroScheduleSchema>;
```

### SW 側での FCM バックグラウンドメッセージ受信

SW は `message` イベントで Firebase を初期化し、`onBackgroundMessage` でプッシュを受信します。

```javascript
// public/sw.js

importScripts("https://www.gstatic.com/firebasejs/11.8.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.8.1/firebase-messaging-compat.js");

let firebaseInitialized = false;

self.addEventListener("message", (event) => {
  if (event.data?.type === "FIREBASE_CONFIG" && !firebaseInitialized) {
    firebase.initializeApp(event.data.config);
    const messaging = firebase.messaging();

    // バックグラウンドメッセージ受信
    messaging.onBackgroundMessage((payload) => {
      const title = payload.notification?.title || payload.data?.title || "Pomovue";
      const body = payload.notification?.body || payload.data?.body || "";

      self.registration.showNotification(title, {
        body,
        icon: "/images/icon.svg",
        badge: "/images/icon.svg",
        tag: "pomovue-timer",
        renotify: true,
      });
    });

    firebaseInitialized = true;
  }
});
```

FCM は通常 `firebase-messaging-sw.js` を探しますが、Pomovue では `useServiceWorker` で `sw.js` を登録しているため、compat SDK を使って同一ファイル内で初期化しています。

---

## 通知の二重送信防止

### `tag: "pomovue-timer"` による上書き

SW 通知も FCM 通知も、どちらも `tag: "pomovue-timer"` を指定しています。同じ `tag` の通知は **新しいもので上書き** されるため、タイマーが連続完了しても通知が積み重なりません。

`renotify: true` を合わせて指定することで、上書き時もサウンドや振動が再度発火します（指定しないと静かに置き換えられるだけになります）。

### タブ間ロックによる重複防止

複数タブで同じアカウントを開いている場合、タイマーゼロ到達時に通知と自動記録が各タブで発火するリスクがあります。Pomovue では `localStorage` ベースの簡易ロックで対処しています。

```typescript
// src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

const NOTIFICATION_LOCK_KEY = "pomovue:notification:lock";
const NOTIFICATION_LOCK_TTL = 3000;

const acquireNotificationLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(NOTIFICATION_LOCK_KEY);
  if (last && now - Number(last) < NOTIFICATION_LOCK_TTL) return false;
  localStorage.setItem(NOTIFICATION_LOCK_KEY, String(now));
  return true;
};
```

最初にロックを取得したタブだけが通知を発火します。TTL（3000ms）以内に同じロックキーが書き込まれていれば、後発のタブは通知をスキップします。

### サーバー側スケジュールの削除タイミング

タイマーゼロ到達時、`onWorkingComplete` は最初に `deletePomodoroSchedule()` を呼び出します。

```typescript
// src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

// DBスケジュール削除 → 完了モーダル表示 → 通知発火 → セッション自動記録 の順で実行
// DBスケジュールを最初に削除して、pg_cron による FCM Push の重複送信を防ぐ
const onWorkingComplete = (
  taskId: string | null,
  sessionCount: number,
  isRestored: boolean,
): void => {
  deletePomodoroSchedule();
  setShowCompletionModal(true);
  setIsLiveCompletion(!isRestored);
  notifyOnceIfEligible(isRestored, NOTIFICATION_TYPE.WORKING_COMPLETE);
  recordSessionIfEligible(taskId, sessionCount);
};
```

タブがアクティブな状態でタイマーがゼロになった場合、SW 即時通知が発火すると同時に、DB のスケジュールを削除することで pg_cron による FCM Push の二重送信を防ぎます。

---

## ライフサイクルとスケジュール同期

タイマーの各操作に応じて SW とサーバーを連携させる必要があります。

| 操作 | フロントエンド | サーバー |
|---|---|---|
| 開始 (start) | SW に `FIREBASE_CONFIG` 送信済みを確認 | `POST /api/pomodoro-schedules` でスケジュール登録 |
| 一時停止 (pause) | タイマー停止 | `DELETE /api/pomodoro-schedules` で未通知スケジュール削除 |
| 再開 (resume) | タイマー再開 | `POST /api/pomodoro-schedules` で残り時間から `notifyAt` を再計算して登録 |
| 停止 (stop) | タイマーリセット | `DELETE /api/pomodoro-schedules` で未通知スケジュール削除 |
| ゼロ到達 | 即時通知発火 + モーダル表示 | `DELETE /api/pomodoro-schedules` でスケジュール削除（FCM 重複防止） |

`notifyAt` は「現在時刻 + タイマー残り時間」で計算します。resume 時も残り時間から再計算するため、一時停止中の経過時間が誤ってカウントされません。

:::message
pause → resume を繰り返すたびにサーバーへのリクエストが発生します。ネットワーク遅延やオフライン時のエラーは `catch` で握り潰し、通知の失敗がタイマー操作を妨げないようにしています。
:::

---

## まとめ — 段階的に通知の確実性を上げる

Notification API だけでは「タブを閉じると通知が届かない」。Service Worker を加えると「ブラウザが動いていれば届く」。FCM Push まで実装して初めて「ブラウザが閉じていても届く」になります。

重要なポイントを整理します。

**Phase 1 → Phase 2**
- `showSwNotification` が `false` を返したときだけ `new Notification()` にフォールバックする
- SW への `postMessage` は `controller` が `null` のときは送らない

**Phase 2 → Phase 3**
- FCM は `firebase-messaging-sw.js` を探すが、`getToken` に `serviceWorkerRegistration` を渡すことで既存の SW を再利用できる
- SW 内では `process.env` が使えないため、Firebase Config はメインスレッドから `postMessage` で渡す

**二重送信防止**
- `tag: "pomovue-timer"` で通知を上書き（積み重なりを防止）
- `localStorage` ベースの簡易ロックでタブ間の重複を防止
- タイマーゼロ到達時に DB スケジュールを削除して FCM と即時通知の重複を防止

通知の信頼性は「確実に届く」だけでなく「余分に届かない」も同じくらい重要です。三層のレイヤーを整理しながら、それぞれの限界と補完関係を理解することで、ユーザーを驚かせない通知体験を設計できます。

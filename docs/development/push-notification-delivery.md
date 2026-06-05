# Push 通知 配信設計（FCM + Cloudflare Workers Cron）

ポモドーロのバックグラウンド完了通知を **end-to-end で配信する**ための設計メモ。
[pomodoro-migration-plan.md](./pomodoro-migration-plan.md) の **Stage2 §5 / §6「Cloudflare 側送信 cron の有無＝最大の未確定点」** を埋めることを主眼とする。**実装前の合意用**。確定後に本実装へ落とし込む。

関連: [api-routes.md](./api-routes.md)（push-subscriptions / pomodoro-schedules）, [pomodoro-timer.md](./pomodoro-timer.md), [infrastructure.md](../overview/infrastructure.md)。

---

## 1. 目的・スコープ

- **やること**: タブ非アクティブ / 閉 / スマホスリープ時でも、ポモドーロのセッション境界（集中終了・休憩終了）でプッシュ通知を出す。
- **やらないこと（本メモ外）**: フォアグラウンドのデスクトップ通知・サウンド（Stage1 で完結済み）。汎用の任意プッシュ配信（リマインダー等）は将来拡張。

---

## 2. 現状の棚卸し（調査結果・2026-06-05 時点）

### すでに揃っているもの（再実装不要）

| 区分 | 項目 | 場所 |
|---|---|---|
| DB | `fcm_tokens`（`(user_id, token)` 一意） | `src/external/db/drizzle.ts:105` |
| DB | `pomodoro_schedules`（`notify_at` / `session_start` / `notified` / `fcm_token_id`、**`(notified, notify_at)` に index**） | `src/external/db/drizzle.ts:125` |
| API | `POST` / `DELETE /api/push-subscriptions`（FCM トークン upsert/削除） | `src/server/routes/push-subscriptions.ts` |
| API | `POST` / `DELETE /api/pomodoro-schedules`（未通知を置換作成 / 全削除） | `src/server/routes/pomodoro-schedules.ts` |
| `_logic` | `upsertFcmToken` / `deleteFcmToken` / `createPomodoroSchedule` / `deletePendingSchedules`（全て **userId スコープ + テスト済**） | `src/server/_logic/push-subscriptions`, `.../pomodoro-schedules` |
| SW | Service Worker（`FIREBASE_CONFIG` を postMessage 受信 → `onBackgroundMessage` / `push` / `notificationclick`） | `public/sw.js` |
| OpenAPI | `PushSubscription` / `PomodoroSchedule` / `PomodoroScheduleCreate` | `api-spec/openapi.yaml` |

> `pomodoro_schedules` の DB コメントにも「Cron がチェックして Push 通知を送信」とあり、**スキーマは Cron 配信前提で設計済み**。`(notified, notify_at)` index はポーリングクエリ `WHERE notified = 0 AND notify_at <= now` 用。

### 「半移行」で手を入れるもの（Next.js 規約が残存）

| ファイル | 現状の問題 | 対応 |
|---|---|---|
| `src/external/client/firebase/config.ts` | `process.env.NEXT_PUBLIC_FIREBASE_*` | `import.meta.env.VITE_FIREBASE_*` へ |
| `src/shared/hooks/useServiceWorker.ts` | `"use client"` + `process.env.NEXT_PUBLIC_*` | `"use client"` 除去 + `VITE_*` へ |
| `src/shared/lib/push-subscription.ts` | `process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY` / `@constants/api-routes` / 生 `fetch` | `VITE_*` + openapi-fetch（`apiClient.POST("/api/push-subscriptions")`）へ |

> 配線も未復帰: `AppLayout.tsx:14`「useServiceWorker は push 通知の移行（Stage2）時に戻す」/ `PomodoroProvider.tsx:46`「FCM / pomodoro-schedules は Stage2 で追加」。

### 完全に欠落していたもの（**本メモの設計対象** — P4/P5 で解消済み。§7 進捗表参照）

1. **Worker の Cron `scheduled` ハンドラ** — `src/server/index.ts` を fetch+scheduled の複合 default export に変更（P5）。
2. **wrangler の Cron トリガー** — `wrangler.toml` に `[triggers] crons = ["* * * * *"]`（preview にも別途定義）を追加（P5）。
3. **FCM 送信ロジック** — `src/server/lib/fcm/`（WebCrypto JWT→access_token / `sendFcm`）+ `_logic/pomodoro-schedules/cron/`（ポーリング→送信→`notified` 更新）を追加（P4/P5）。
4. **サーバ用 Firebase シークレットの env バインディング** — `AppEnv.Bindings`（`src/server/types.ts`）に `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` を追加（P4）。

---

## 3. アーキテクチャ全体像

```
[Web / React]                          [Cloudflare Worker (Hono)]              [Google]
  ① 通知許可 (Notification.requestPermission)
  ② getToken(vapidKey) ──────POST /api/push-subscriptions──▶ upsertFcmToken → fcm_tokens
  ③ ポモ開始時                ─POST /api/pomodoro-schedules─▶ createPomodoroSchedule → pomodoro_schedules
                                                                  (notified=false, notify_at=終了時刻)

                              ┌─ Cron (毎分) ─ scheduled() ─┐
                              │  SELECT * FROM pomodoro_schedules
                              │   WHERE notified=0 AND notify_at<=now   (index 利用)
                              │  → 各 fcm_token に対し                  ──HTTP v1 send──▶ FCM
                              │  → 成功: notified=1 / 失効(404/410): fcm_token 削除
                              └──────────────────────────────┘
                                                                          │
  [Service Worker] ◀───────── onBackgroundMessage / push (data-only) ◀────┘
  showNotification → notificationclick → /tasks にフォーカス
```

要点:
- **送信主体は Cron（`scheduled`）であってリクエストハンドラではない**。ユーザーがタブを閉じても Worker 側で配信が走る。
- メッセージは **data-only**（`{ data: { title, body, taskId, sessionStart, entryId } }`）。`public/sw.js` の `onBackgroundMessage` が `payload.data.*` を前提にしているため `notification` ペイロードは使わない（OS の自動表示を避け、SW で表示を制御）。

---

## 4. 配信トリガー設計（Cloudflare Workers Cron）

### 4.1 wrangler.toml

```toml
# 既存に追記
[triggers]
crons = ["* * * * *"]   # 毎分（Workers Cron の最小粒度）

[env.preview.triggers]
crons = ["* * * * *"]   # env 間で継承されないため再定義
```

> ポモドーロの通知時刻は分精度で十分。秒精度が要るなら `notify_at <= now + 30s` の先読み + SW 側 setTimeout で吸収する案もあるが、まずは毎分ポーリングで開始する。

### 4.2 Worker エントリ（`src/server/index.ts`）

`export default app` を **fetch + scheduled の複合 default export** に変更する。

```ts
// 既存の Hono app はそのまま
const handler = {
  fetch: app.fetch,
  scheduled: async (_event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) => {
    ctx.waitUntil(runPomodoroPushCron(env));
  },
};
export default handler;
```

- `scheduled` には HTTP ミドルウェア（`dbMiddleware` / `authMiddleware`）が通らない。**Cron 用に独自の Drizzle Client を生成**する（`dbMiddleware` のクライアント生成ロジックを共通関数に切り出して再利用）。
- 認証は無い（システム処理）。ただし **DB クエリは引き続き各レコードの `user_id` でトークンを引く**ので越境はしない。

### 4.3 Cron 本体（新規 `src/server/_logic/pomodoro-schedules/cron/` 想定）

擬似コード:

```
runPomodoroPushCron(env):
  creds = readFcmCredentials(env)
  if (!creds) return                                        // 未設定環境（preview/local）は何もしない
  db = createDb(env)
  due = SELECT s.*, t.title AS taskTitle                     // タスク名は通知本文に使う
        FROM pomodoro_schedules s
        JOIN tasks t ON t.id = s.task_id
        WHERE s.notified = 0 AND s.notify_at <= now
        ORDER BY s.notify_at LIMIT N                         // 古い順・1 起動の上限（取りこぼしは次の分で回収）
  if due is empty: return
  accessToken = await getFcmAccessToken(creds)               // §5（メモリキャッシュ）
  for each schedule:
    entryId = ensurePomodoroTimeEntry(db, userId, schedule)  // 送信可否によらずサーバ側で記録（冪等）
    target = schedule.fcm_token_id                           // ポモを開始したデバイスのみ
             ? fetchFcmTokenById(db, userId, schedule.fcm_token_id)
             : none
    if target:
      res = await sendFcm(accessToken, target.token, buildPayload(schedule, entryId))
      if res.unregistered: deleteFcmToken(db, userId, target.token)  // 404/410
    markNotified(db, schedule.id)                            // notified = 1
```

- **送信先は開始デバイスのみ**: `schedule.fcm_token_id`（ポモを開始した端末のトークン）1 件にだけ送る。未指定 / 削除済みなら送信せず `notified` だけ立てる。
- **サーバ側で TimeEntry を記録**: 送信可否によらず `ensurePomodoroTimeEntry` で `(user_id, task_id, started_at)` の一意制約により冪等に記録する。タブを閉じた / 端末スリープ等のバックグラウンド完了でも記録が残り、開いたままのクライアント自動記録とは二重化しない。記録した `entryId` は payload に載せ、通知タップ時の振り返り遷移に使う。
- **冪等性**: `notified` フラグで二重送信を防ぐ。`LIMIT` で 1 起動の負荷を抑え、未処理は次の分で回収（毎分実行のため遅延は最大 ~1 分）。
- **失効トークン掃除**: FCM が `UNREGISTERED`（HTTP 404/410）を返したら `fcm_tokens` から削除。

---

## 5. FCM 送信方式（HTTP v1 API）

レガシー Server Key（`Authorization: key=...`）は **2024 年に廃止済み**のため使わない。**FCM HTTP v1 API + サービスアカウント**で送る。

```
POST https://fcm.googleapis.com/v1/projects/{FIREBASE_PROJECT_ID}/messages:send
Authorization: Bearer {access_token}
Body: { "message": { "token": "<fcm_token>", "data": { "title": "...", "body": "...", "taskId": "...", "sessionStart": "...", "entryId": "..." } } }
```

### access_token の取得（Workers / Web Crypto で完結）

1. サービスアカウント（`FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`）で JWT を作る
   - header `{alg:"RS256", typ:"JWT"}` / claim `{ iss: client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat, exp: iat+3600 }`
   - **署名は `crypto.subtle.importKey("pkcs8", ...)` + `sign("RSASSA-PKCS1-v1_5", ...)`**（Workers の WebCrypto で実装可。Node 専用ライブラリ不要）
2. `POST https://oauth2.googleapis.com/token`（`grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion={jwt}`）で `access_token` に交換
3. **access_token は ~1h 有効。Worker のモジュールスコープ変数にメモリキャッシュ**し、毎分の Cron で使い回す（期限前に再取得）

> ライブラリ選定は本実装時に確認。`firebase-admin` は Node 前提で Workers では重い/動かない可能性が高いため、**WebCrypto による自前 JWT 署名 + fetch** を第一候補とする。軽量な `web-push` は VAPID Web Push 用で FCM v1 とは別系統のため不採用（既存実装が `getToken(vapidKey)` = FCM 経由のため）。

---

## 6. 環境変数設計（**最重要・要ユーザー対応**）

> **セキュリティ規約**: `.env*`（`.env.example` 除く）は読み書きしない。**実際の値の設定はユーザーが行う**。本メモはキー名と置き場所のみ定義する。

### 6.1 クライアント（バンドルに埋め込まれ公開される — 秘密不可）

Vite は **`VITE_` プレフィックスのみ**をクライアントへ公開する。Firebase の Web 設定値・VAPID 公開鍵は元来クライアント公開前提なので OK。

| キー（新） | 旧 | 備考 |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | `NEXT_PUBLIC_FIREBASE_API_KEY` | |
| `VITE_FIREBASE_AUTH_DOMAIN` | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | |
| `VITE_FIREBASE_PROJECT_ID` | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | |
| `VITE_FIREBASE_STORAGE_BUCKET` | `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | |
| `VITE_FIREBASE_APP_ID` | `NEXT_PUBLIC_FIREBASE_APP_ID` | |
| `VITE_FIREBASE_VAPID_KEY` | `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | **公開鍵**（秘密ではない） |

置き場所: ルート `.env`（Vite が読む。`VITE_` のみ露出）。`.env.example` にキー名（値は空）を追記。

### 6.2 サーバ（Worker のシークレット — **絶対にバンドルに含めない**）

`src/server/types.ts` の `AppEnv.Bindings` に追加:

| キー | 内容 | 取得元 |
|---|---|---|
| `FIREBASE_PROJECT_ID` | プロジェクト ID | サービスアカウント JSON `project_id` |
| `FIREBASE_CLIENT_EMAIL` | サービスアカウントのメール | JSON `client_email` |
| `FIREBASE_PRIVATE_KEY` | **秘密鍵**（PEM。改行は `\n` エスケープ要） | JSON `private_key` |

置き場所:
- **ローカル / preview**: `.dev.vars` / `.dev.vars.preview`（gitignore 対象。既存の Turso/BetterAuth と同様）
- **本番**: `wrangler secret put FIREBASE_PRIVATE_KEY`（等）。**`wrangler.toml` の `[vars]` には置かない**（平文 git 混入を防ぐ）

> `VITE_*`（公開）と `FIREBASE_*`（秘密）を**名前空間で明確に分ける**ことで、秘密鍵がクライアントバンドルに混入する事故を防ぐ。`FIREBASE_PRIVATE_KEY` を `VITE_` プレフィックスにしては**絶対にいけない**。

---

## 7. データモデル（既存テーブルを流用・変更不要）

- `fcm_tokens(id, user_id, token, user_agent, created_at, updated_at)` — `(user_id, token)` 一意。1 ユーザー複数デバイス可。
- `pomodoro_schedules(id, user_id, task_id, notify_at, session_start, notified, fcm_token_id, created_at)` — 「未通知は 1 ユーザー 1 件」を `createPomodoroSchedule` が保証（作成時に未通知を delete）。`notified` で送信済み判定。

> マイグレーション不要。Cron 実装は既存スキーマに乗るだけ。

---

## 8. セキュリティ

- **秘密鍵はサーバ専用シークレット**。クライアント公開（`VITE_`）・`wrangler.toml [vars]`・コミット・PR 本文に含めない。
- VAPID 公開鍵・Firebase Web 設定はクライアント公開で問題なし（仕様上公開前提）。
- Cron は認証レスだが、**通知対象トークンは各 schedule の `user_id` から引く**ため越境送信は起きない（既存の userId スコープを維持）。
- 失効/無効トークンは即削除（不要送信・情報漏れの面を縮小）。

---

## 9. 段階的実装計画（PR 分割案・スタック PR 継続）

`pomodoro-migration-plan.md` の Stage2 を本メモで具体化。テーマごとに小さく分ける。

| # | 内容 | 主な変更 | 依存 | 状態 |
|---|---|---|---|---|
| P1 | **Web 半移行の解消** | `config.ts` / `useServiceWorker.ts` / `push-subscription.ts` を `VITE_*` + openapi-fetch 化、`"use client"` 除去、`.env.example` にクライアントキー追記 | Stage1 完了後 | ✅ 完了（PR #519） |
| P2 | **登録フロー配線** | 設定画面に通知タブ（デスクトップ通知 / サウンドのトグル）、許可後 `registerPushSubscription`、`useServiceWorker` を AppLayout に復帰 | P1 | ✅ 完了（PR #519） |
| P3 | **schedule 作成配線** | PomodoroProvider の start/resume で `POST /api/pomodoro-schedules`、pause/stop/reset で `DELETE`。`api/pomodoroSchedules.ts` + `usePomodoroSchedule` 経由（通知 ON かつ権限 granted のときのみ・best-effort） | P1 | ✅ 完了 |
| P4 | **FCM 送信基盤（サーバ）** | `AppEnv.Bindings` に Firebase 追加、WebCrypto JWT→access_token、`sendFcm`、失効トークン掃除 + テスト | 独立（並行可） | ✅ 完了 |
| P5 | **Cron 配線** | `wrangler.toml [triggers]`、`index.ts` を fetch+scheduled に、`runPomodoroPushCron` + テスト | P4 | ✅ 完了 |
| P6 | **疎通確認 / 実機** | ローカル `wrangler dev --test-scheduled`、実機（モバイル含む）バックグラウンド確認、docs 更新 | P1–P5 | 未着手 |

> P4/P5（サーバ送信）と P1–P3（Web）は依存が薄いので並行可能。**最大リスクの P4/P5 を先に疎通させる**と安全。

---

## 10. 検証手順

```bash
npm run typecheck
npm run lint:check                                   # server + external（FCM 送信は server スコープ＝CI ゲート対象）
npx prettier --check "src/shared/**/*.{ts,tsx}"     # web 半移行分
npm run test:ci
```

Cron のローカル疎通:
```bash
wrangler dev --test-scheduled                        # /__scheduled?cron=* * * * * を叩いて scheduled を発火
curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
```

手動（実機）:
- 通知許可 → タブを閉じる → ポモ終了時刻にプッシュ受信 → 通知タップで `/tasks` 復帰 → TimeEntry が記録されている
- 複数デバイス登録 → ポモを開始したデバイスにのみ届く / そのデバイスの許可取消（失効）後にトークンが掃除される

---

## 11. 未確定事項・要ユーザー対応

1. **Firebase プロジェクト / サービスアカウント**: 既存プロジェクトの再利用可否、サービスアカウント JSON の発行（`FIREBASE_PRIVATE_KEY` 等）。**値の設定はユーザー作業**（私は `.env` を触れない）。
2. **Cron 粒度**: 毎分で開始してよいか（秒精度が要るなら §4.1 の先読み案）。
3. **FCM 送信の実装手段**: WebCrypto 自前署名（第一候補）で進めてよいか。Workers の CPU 時間見積りは §12 を参照（個人〜数十人では非問題）。
4. **通知許可 UI の置き場**: オンボーディング復活か設定画面トグルか（`screens.md` と整合）。
5. **送信失敗の可観測性**: 新スタックは Sentry 未導入。失敗ログをどう残すか（当面 `console.error` + 失効掃除で運用）。

---

## 12. コスト / 無料枠とスケール指針

**結論: 本構成（FCM + Workers Cron）は追加課金ゼロの無料枠で実現できる。** ボトルネックは「1 回の Cron で大量同時送信する」ときの CPU だけで、それはユーザーが増えてからの話。

### 12.1 各サービスの無料枠

| サービス | 無料枠 | 本用途の使用量 |
|---|---|---|
| FCM（送信） | Spark プランで**完全無料・無制限**（件数課金なし・クレカ不要。何人でも無料） | — |
| Cloudflare Workers Free | Cron **5 個** / **10 万リクエスト/日** / **CPU 10ms/起動** | Cron 1 個・毎分=1,440 回/日 |
| Turso（DB） | 既存の無料枠で稼働中 | Cron ポーリングの追加読取は僅か |

> **前提**: Cron（`scheduled`）は**デプロイ済み Worker でのみ稼働**する（ローカルは `--test-scheduled` で擬似発火のみ）。背景 Push を出すには Worker を Cloudflare に**本番デプロイ**する必要がある（デプロイ自体は Free 枠内で無料）。

### 12.2 CPU(10ms) は問題か

**CPU 時間と実時間（wall-clock）は別物**で、10ms は CPU が計算した時間のみ。**ネットワーク待ち（DB / OAuth / FCM の fetch）は CPU に計上されない**。CPU を食うのは JWT 署名（RS256、~1〜3ms。**~1h キャッシュで普段スキップ**）と JSON 処理（1ms 未満）程度。

CPU 時間は「総ユーザー数」ではなく**1 回の Cron で同時処理する件数**（＝その 1 分に通知時刻が重なった人数。設計上 1 ユーザー=未通知 1 件）で決まる。

| 状況 | 1 分の処理件数 | CPU 目安 |
|---|---|---|
| 通常（時刻がバラける） | 0〜数件 | **1ms 未満** |
| トークン更新が当たる分（~1h に 1 回） | +署名 | **+2〜3ms** |
| 現実的ピーク（`LIMIT 25` で区切る） | 25 件 | **~5ms** |
| 病的ケース：多数が同分終了・上限なし | 数十〜100 件 | **~15〜25ms（10ms 超過の恐れ）** |

→ 「9:00 に大勢が 25 分ポモ開始 → 9:25 に集中」のような**同分クラスタリング**だけが注意点。**`LIMIT N`（例: 25 件/分）で区切り残りを次の分に回す**（通知が 1〜2 分遅れても実用上問題なし）+ **access_token / importKey をモジュールスコープにキャッシュ**、で Free 枠内に収まる。

### 12.3 スケール指針

| 規模 | プラン | 対応 |
|---|---|---|
| 〜数十人 | **Workers Free** | `LIMIT N` を入れておけば完全無料 |
| 100 人前後〜 | **Workers Paid（$5/月）** | CPU が **30,000ms（=30 秒）**・リクエストが**月 1,000 万（≒33 万/日）込み**になり CPU・req 双方の懸念が消える |

- 100 人規模では CPU(10ms) より先に **10 万 req/日**の方が当たり得る（アプリの通信量次第。1 人 1,000 req/日 × 100 人 = 10 万/日）。その場合も Workers Paid $5/月で解消。
- **FCM は規模に関係なく常時無料**。

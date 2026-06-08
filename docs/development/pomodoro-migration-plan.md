# ポモドーロタイマー移行計画（Phase 3）

旧スタック `src/features/pomodoro-timer/`（Next.js / 旧 API クライアント）を新スタック（Vite + React Router v7 / Hono + Drizzle / openapi-fetch）へ移行するための計画。**本ドキュメントは実装前の合意用**。完了後に破棄してよい。

関連: 仕様は [pomodoro-timer.md](./pomodoro-timer.md)、画面側の常駐方針は [screens.md](./screens.md)（`/focus` は作らず AppLayout 常駐）。

---

## 1. ブランチ / PR 戦略（合意済み）

スタック PR を継続する。

```
main
 └─ #507 phase03/time-entries-api（API 全テーブル）
      └─ #508 phase03/web-foundation（フロント基盤+各画面）← ここに積む
           └─ Stage1 ブランチ（base = #508）
                └─ Stage2 ブランチ（base = Stage1 or #508）
```

- **Stage1 ブランチ**: `phase03/issue-XXX-pomodoro-core`（`phase03/web-foundation` から分岐 / PR base = `phase03/web-foundation`）
- **Stage2 ブランチ**: `phase03/issue-YYY-pomodoro-push`（Stage1 から分岐、または Stage1 マージ後に web-foundation から）
- **前提作業**: 子ブランチを切る前に `phase03/web-foundation` を push し #508 を最新化する（未 push 18 コミット = 各画面 + review + seed）。push は共有操作のため実行前に確認する。
- Issue 番号は採番後に確定（`XXX` / `YYY` を差し替え）。

---

## 2. 現状の前提（調査結果）

### すでに新スタックに揃っているもの（再実装不要）

| 項目 | 場所 |
|---|---|
| time-entries API（`POST` / `PATCH /:id` / `GET`） | `src/server/routes/time-entries.ts` |
| pomodoro-schedules API（`POST` / `DELETE`） | `src/server/routes/pomodoro-schedules.ts` |
| push-subscriptions API（`POST` / `DELETE`） | `src/server/routes/push-subscriptions.ts` |
| FCM 登録ユーティリティ `registerPushSubscription` | `src/shared/lib/push-subscription.ts`（移行済み） |
| Service Worker | `public/sw.js`（存在。ポモドーロ Push 対応は Stage2 で要確認） |
| グローバル/コンパクトタイマー常駐先 | `src/shared/components/layouts/AppLayout.tsx` / `AppHeader.tsx` |
| 日付ユーティリティ `toDateString` 等 | `src/shared/lib/date.ts` |

### 旧スタック依存で要対応（移行で手を入れる）

| 依存 | 対応 |
|---|---|
| `"use client"`（17 ファイル） | 全削除（SPA/CSR では不要） |
| `@sentry/nextjs`（PomodoroProvider 等） | 削除。エラーは `toast.error` + `console.error` に置換（新スタックは Sentry 未導入） |
| 旧 `fetch + @constants/api-routes`（11 箇所） | openapi-fetch ラッパー（`api/`）へ書換。`throwApiError` は `@external/api-client/error` |
| `@external/dto/time-entry/time-entry.dto`（`FocusLevel` / `CreateTimeEntryInput` / `InterruptionReason`） | 生成型 `components["schemas"][...]` か局所 union 型へ |
| `@features/tasks/hooks/query/useGetTodayPomodoroStats`（ドメイン跨ぎ import） | `fetchTodayPomodoroStats` を `src/shared/pomodoro/api/` に再配置（跨ぎ禁止規約） |
| 旧自作 `useQuery({ fetcher, deps })` | TanStack Query へ |
| `notification-scenarios.test.ts`（`supabase/functions/...` パス参照） | 旧 Edge Function 前提。新スタックは Cloudflare のため破棄 or 書き直し |

---

## 3. 配置方針（提案・要確認）

ポモドーロはルートを持たないグローバル機能（AppLayout 常駐 + 複数画面から利用）。`components/pages/{domain}`（画面単位）には該当しないため、**`src/shared/pomodoro/` に凝集**することを提案する（shared-lib 規約「2つ以上の feature から使われる → shared」に合致）。

```
src/shared/pomodoro/
├── context/        PomodoroContext.tsx / PomodoroProvider.tsx
├── hooks/          provider/*（session/interval/hydration/recovery/wakeLock/notification）
│                   usePomodoro.ts / usePomodoroKeyboard.ts / useNotificationSettings.ts
├── ui/             CircularProgress / CompactTimer / ExpandedPanel /
│                   InterruptionModal / PomodoroCompletionModal / PomodoroStartButton /
│                   PomodoroTimer（全体を組み立てる常駐コンポーネント）
├── api/            timeEntries.ts（create/update）/ pomodoroSchedules.ts（create/delete）/
│                   todayStats.ts（fetchTodayPomodoroStats）
├── lib/            pomodoro-storage.ts / sw-notification.ts
├── constants/      pomodoro-settings.ts / notification.ts / break-tips.ts
└── index.ts        barrel（PomodoroProvider / usePomodoro / PomodoroTimer）
```

> **未確定点**: api/ を「操作配下」に置く state-and-hooks 規約はグローバル機能に綺麗に当てはまらない。上記の実用配置で進めてよいか確認したい。queryKey が必要な取得（today stats）は `src/shared/pomodoro/queryKeys.ts` に Factory を置く。

---

## 4. Stage1: コアタイマー（フォアグラウンド / Push 除外）

これだけでコアループが実働し、review / insights が seed 依存から脱却する。

### スコープ
- Provider + provider hooks + UI + 記録 API（openapi-fetch）
- AppLayout に `PomodoroProvider` + 常駐 `PomodoroTimer`、AppHeader に `CompactTimer`
- tasks（タスク詳細ドロワー）/ goal 詳細に「ポモドーロ開始」を配線
- フォアグラウンドのデスクトップ通知 + サウンド（サーバ不要分）
- 完了 / 中断時に `reviewKeys` / insights の queryKey を `invalidateQueries`（画面自動更新）
- Sentry 除去、`"use client"` 除去、型/パス修正

### ファイル対応表（旧 → 新）

| 旧 (`src/features/pomodoro-timer/`) | 新 (`src/shared/pomodoro/`) | 主な変更 |
|---|---|---|
| `context/PomodoroContext.tsx` | `context/PomodoroContext.tsx` | use client 除去 / 型を生成型へ |
| `context/PomodoroProvider.tsx` | `context/PomodoroProvider.tsx` | Sentry 除去 / import 修正 / api 差し替え |
| `hooks/provider/usePomodoroSession.ts` | `hooks/provider/usePomodoroSession.ts` | create/update API 差し替え |
| `hooks/provider/usePomodoroInterval.ts` | 同左 | パス修正のみ |
| `hooks/provider/usePomodoroHydration.ts` | 同左 | localStorage 移植（storage lib 経由） |
| `hooks/provider/usePomodoroRecovery.ts` | 同左 | today stats / update API 差し替え |
| `hooks/provider/useWakeLock.ts` | 同左 | そのまま（ブラウザ API） |
| `hooks/provider/usePomodoroNotification.ts` | 同左 | foreground 分のみ Stage1 / FCM 予約は Stage2 |
| `hooks/usePomodoro.ts` | `hooks/usePomodoro.ts` | useContext ラッパー（ほぼそのまま） |
| `hooks/usePomodoroKeyboard.ts` | 同左 | そのまま |
| `hooks/useNotificationSettings.ts` | 同左 | localStorage 移植 |
| `hooks/mutation/createTimeEntryMutation.ts` | `api/timeEntries.ts` `createTimeEntry` | openapi-fetch（`POST /api/time-entries`） |
| `hooks/mutation/updateTimeEntryMutation.ts` | `api/timeEntries.ts` `updateTimeEntry` | openapi-fetch（`PATCH /api/time-entries/:id`） |
| （旧 tasks）`fetchTodayPomodoroStats` | `api/todayStats.ts` | `GET /api/time-entries?sessionType=pomodoro&from&to` から件数算出 |
| `lib/pomodoro-storage.ts` | `lib/pomodoro-storage.ts` | そのまま（DOM/localStorage） |
| `constants/pomodoro-settings.ts` / `notification.ts` / `break-tips.ts` | `constants/*` | そのまま |
| `components/client/PomodoroTimer.tsx` | `ui/PomodoroTimer.tsx` | use client 除去 |
| `components/ui/*`（CircularProgress / CompactTimer / ExpandedPanel / InterruptionModal / PomodoroCompletionModal / PomodoroStartButton） | `ui/*` | use client 除去 / import 修正 |

### 配線（新規）
- `AppLayout.tsx`: `<PomodoroProvider>{children}<PomodoroTimer/></PomodoroProvider>`
- `AppHeader.tsx`: 右上に `<CompactTimer/>`
- `tasks/today/ui/TaskDetailDrawer.tsx`: `PomodoroStartButton`（`usePomodoro().startPomodoro`）配線
- `goals/detail/...`: 開始ボタン（screens.md「未実装」を解消）
- 完了/中断後: today 進捗 + `reviewKeys` / insights を invalidate

### チェックリスト
- [ ] `src/shared/pomodoro/` 雛形作成（barrel 含む）
- [ ] context / provider 移植（Sentry・use client 除去）
- [ ] provider hooks 移植
- [ ] api/（timeEntries / todayStats）を openapi-fetch で実装 + テスト
- [ ] ui/ 移植
- [ ] AppLayout / AppHeader へ常駐
- [ ] tasks / goal 詳細に開始ボタン配線
- [ ] 完了/中断時の invalidate（review / insights）
- [ ] tsconfig.app.json の include に `src/shared/pomodoro/**` 追加確認（shared は既に対象か要確認）
- [ ] typecheck / lint:check / frontend prettier / test:ci

---

## 5. Stage2: Push 通知 / Service Worker

バックグラウンド（タブ非アクティブ/閉）でも完了通知を出す。サーバ送信に依存。

### スコープ
- `registerPushSubscription`（`src/shared/lib/push-subscription.ts`）を Provider から利用
- `api/pomodoroSchedules.ts`（`POST` / `DELETE /api/pomodoro-schedules`）— 旧 `lib/pomodoro-schedule.ts` 相当
- `lib/sw-notification.ts` 移植 + `public/sw.js` がポモドーロ Push ペイロードを処理できるか確認/対応
- Cloudflare 側の Push 送信（`pomodoro_schedules` を見て FCM 送信する cron / worker）の存在確認

### チェックリスト
- [ ] `api/pomodoroSchedules.ts`（create/delete）+ テスト
- [ ] Provider の start/resume/pause/reset に schedule 登録/削除を再配線
- [ ] sw-notification 移植
- [ ] `public/sw.js` のポモドーロ Push 対応確認（必要なら拡張）
- [ ] Cloudflare cron/worker での Push 送信パス確認（**最大の未確定点**）
- [ ] 実機（モバイル含む）でバックグラウンド通知を確認

---

## 6. リスク / 未確定事項

1. **Push の end-to-end**（最大リスク）: `public/sw.js` のペイロード処理と Cloudflare 側送信 cron の有無が未確認。Stage2 で先に疎通を確認してから着手する。Stage1 は Push なしで完結するため切り離す。
2. **配置（shared/pomodoro）**: §3 の構造で合意するか。
3. **テスト移植**: provider hooks の既存テストは移植価値が高い。`notification-scenarios.test.ts`（旧 Edge Function 依存）は破棄候補。
4. **型**: `FocusLevel` / `InterruptionReason` を生成型に寄せるか局所定義にするか（seed / 集計と一致していることは確認済み）。

---

## 7. 検証手順（Stage1）

```bash
npm run typecheck
npm run lint:check
npx prettier --check "src/shared/pomodoro/**/*.{ts,tsx}"
npm run test:ci
```

手動（`npm run dev` + ローカル Turso にログイン）:
- タスク詳細から開始 → カウントダウン → 完了モーダルで集中度記録 → time entry 作成 → review / insights に反映
- 中断フロー（理由 + 集中度 → 中断 entry）
- 一時停止 / 再開、ページ遷移しても継続（グローバル常駐）
- リロード後の localStorage 復元

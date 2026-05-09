# ポモドーロタイマー仕様書

**更新日**: 2026-05-09

---

## ファイル構成

```
src/features/pomodoro-timer/
├── context/
│   ├── PomodoroContext.tsx          # Context 定義・型・initialState
│   └── PomodoroProvider.tsx         # Provider 本体（ライフサイクル管理）
├── lib/
│   ├── pomodoro-storage.ts          # localStorage 操作（loadState, saveState, recalculateTimeRemaining）
│   ├── pomodoro-storage.test.ts     # pomodoro-storage のテスト
│   ├── push-subscription.ts         # FCM トークン登録ヘルパー
│   └── pomodoro-schedule.ts         # サーバーサイド通知スケジュール管理
├── components/
│   ├── client/
│   │   ├── PomodoroTimer.tsx        # タイマー UI
│   │   ├── CompactTimer.tsx         # ヘッダー内コンパクトタイマー
│   │   ├── ExpandedPanel.tsx        # クリック展開パネル
│   │   ├── PomodoroStartButton.tsx  # 開始ボタン
│   │   ├── PomodoroCompletionModal.tsx  # 作業完了モーダル
│   │   └── InterruptionModal.tsx    # 中断モーダル
│   └── ui/
│       └── CircularProgress.tsx     # 円形プログレスバー
├── constants/
│   ├── pomodoro-settings.ts         # タイマー設定値（WORK_MINUTES, SHORT_BREAK_MINUTES）
│   ├── notification.ts              # 通知メッセージ定義
│   └── break-tips.ts               # 休憩チップ
└── hooks/
    ├── usePomodoro.ts               # Context 消費フック
    ├── usePomodoroKeyboard.ts       # キーボードショートカット（Space / Escape）
    ├── usePomodoroKeyboard.test.ts
    ├── useNotificationSettings.ts   # 通知・サウンド設定の読み書き
    ├── useNotificationSettings.test.ts
    ├── provider/                    # PomodoroProvider 内部で使用するフック群
    │   ├── usePomodoroSession.ts    # セッション完了処理（autoRecord + updateFocusLevel）
    │   ├── usePomodoroHydration.ts  # 状態の復元・永続化・タブ間同期
    │   ├── usePomodoroHydration.test.ts
    │   ├── usePomodoroInterval.ts   # カウントダウン・ゼロ到達時の遷移処理
    │   ├── usePomodoroInterval.test.ts
    │   ├── usePomodoroNotification.ts  # デスクトップ通知・サウンド発火
    │   ├── usePomodoroNotification.test.ts
    │   └── useWakeLock.ts             # Screen Wake Lock API（画面スリープ防止）
    └── mutation/
        ├── createTimeEntryMutation.ts  # タイムエントリー作成 API 呼び出し
        └── updateTimeEntryMutation.ts  # タイムエントリー更新（集中度 PATCH）
```

---

## 基本コンセプト

ポモドーロ・テクニックに基づき、集中作業と休憩を繰り返すことで生産性を高める。
ユーザーが主体的にリズムをコントロールできることを重視し、休憩や次のセッションは自動開始しない。

---

## タイマー設定（デフォルト値）

| 項目 | デフォルト | 設定変更 |
|------|-----------|----------|
| 作業時間 | 25分 | 固定（`pomodoro-settings.ts`） |
| 短い休憩 | 5分 | 固定（`pomodoro-settings.ts`） |
| 週間ポモドーロ目標 | 20 | 可（localStorage: `pomovue:pomodoro-settings`） |

---

## ステータス遷移

```
idle → working → idle
                  ↑ 完了モーダルで集中度を選択して記録完了
                  ↑ ユーザーが任意で休憩を開始できる

idle → working → (中断) → idle
                  ↑ 中断モーダルで記録有無・理由を選択

idle → break → idle
       ↑ 完了後にユーザーが「休憩する」を選択した場合のみ遷移
```

### ステータス一覧

| ステータス | 説明 |
|-----------|------|
| `idle` | 待機状態。タスクを選んでポモドーロを開始できる |
| `working` | 作業中。タイマーがカウントダウンしている |
| `break` | 休憩中（デフォルト5分） |

---

## PomodoroState 型定義

```typescript
type PomodoroState = {
  status: "idle" | "working" | "break";
  taskId: string | null;
  taskTitle: string;
  goalId: string | null;
  goalColor: string | null;
  timeRemaining: number;   // 残り秒数
  totalDuration: number;   // セッション全体の秒数
  sessionCount: number;    // 連続完了セッション数
  startedAt: string | null; // ISO 8601 タイムスタンプ（一時停止時は null）
};
```

---

## フロー詳細

### 1. ポモドーロ開始 (`startPomodoro`)

- タスク画面の「今日」カラムのタスクリストから対象タスクを選択
- タスクカードの開始ボタンを押すとタイマーが `working` に遷移
- `sessionCount` は 0 から開始
- 初回開始時にブラウザ通知の権限リクエストを行う（`Notification.permission === "default"` の場合）

### 2. 作業中（working）

- カウントダウンタイマーが表示される
- ヘッダーにコンパクトタイマー（`CompactTimer`）、クリックで展開パネル（`ExpandedPanel`）を表示
- 操作可能なアクション:
  - **一時停止** (`pausePomodoro`): `startedAt` を null にして経過時間を固定
  - **再開** (`resumePomodoro`): 経過時間を保持したまま `startedAt` を再設定
  - **やめる（中断）** (`stopPomodoro`): 作業を途中で終了 → 中断モーダルへ

### 3. 作業完了（タイマーが 0 に到達）

- **タイムエントリーが自動記録される**（`autoRecord`、focusLevel: null、completed: true）
  - タブ間の二重記録防止ロック（`acquireAutoRecordLock`）で別タブでは記録しない
- 完了モーダル（`PomodoroCompletionModal`）が表示される
- 紙吹雪（confetti）エフェクトで達成感を演出
- デスクトップ通知 + サウンドで完了を通知
- ユーザーは集中度（高 / 普通 / 低）を任意で選択
  - 選択すると自動記録済みの TimeEntry に `PATCH` で集中度を更新（`updateFocusLevel`）
- 60秒以内に選択しない場合は自動でモーダルを閉じる（記録は完了済み）
- `sessionCount` がインクリメントされ、ステータスが `idle` に戻る
- **休憩は自動開始しない** — ユーザーが任意で選択する

### 4. 休憩の選択（完了後）

完了モーダルで集中度を選択した後（または未選択で閉じた後）、以下の選択肢を提示する:

- **「休憩する」ボタン** (`startBreak`): 休憩タイマー（5分）を開始
- **モーダルを閉じる / 何もしない**: そのまま `idle` 状態になる

### 5. 休憩中（break）

- 休憩タイマーがカウントダウンする
- 操作可能なアクション:
  - **スキップ** (`skipBreak`): 休憩をスキップし次の作業を即開始 → `working` に遷移
  - **-2分** (`shortenBreak`): 休憩時間を2分短縮（最低60秒、クールダウン300ms）
  - **+5分** (`extendBreak`): 休憩時間を5分延長（クールダウン300ms）
  - **やめる** (`stopPomodoro`): 休憩を終了 → `idle` に遷移
- 休憩チップ（ストレッチ、水分補給などのヒント）を表示

### 6. 休憩終了（タイマーが 0 に到達）

- ステータスが `idle` に戻る
- デスクトップ通知 + サウンドで休憩終了を通知
- toast 通知で「次のポモドーロを始めましょう。」と表示
- **自動で次の作業は開始しない**

### 7. 中断フロー

作業中に「やめる」を押した場合:

- 中断モーダル（`InterruptionModal`）が表示される
- 経過時間（分）を表示
- 選択肢:
  - **作業時間を記録する**: トグルで ON/OFF（5分未満はデフォルト OFF）
  - **中断理由**: 割り込み(`external`) / 自己中断(`self`) / 会議(`meeting`) / その他(`other`)
  - **集中度**: 高 / 普通 / 低
  - **「記録して終了」** (`confirmInterruption`): タイムエントリーを API に記録（completed: false）
  - **「記録しない」**: 記録せず終了
- 中断後は `idle` に戻る

---

## キーボードショートカット (`usePomodoroKeyboard`)

| キー | 状態 | アクション |
|------|------|-----------|
| Space | `working` + 実行中 | 一時停止 |
| Space | `working` + 一時停止中 | 再開 |
| Escape | `working` / `break` | 中断（やめる） |

- `INPUT`, `TEXTAREA`, `SELECT`, `contentEditable` 要素にフォーカス中は無効

---

## 通知システム

### デスクトップ通知 (`usePomodoroNotification`)

ブラウザの Notification API を使用してタイマー完了を通知する。

| イベント | 通知タイトル | 通知本文 |
|---------|-------------|---------|
| 作業完了 | 「ポモドーロ完了！」 | 「お疲れさまでした。集中度を記録しましょう。」 |
| 休憩終了 | 「休憩終了！」 | 「次のポモドーロを始めましょう。」 |

- 通知クリックでウィンドウにフォーカスし通知を閉じる
- Notification API 未対応・権限拒否の場合は通知をスキップ

### サウンド通知

- `/sounds/complete.wav` を再生
- Autoplay 制限でブロックされた場合は無視

### 通知設定 (`useNotificationSettings`)

| 設定項目 | localStorage キー | デフォルト |
|---------|------------------|-----------|
| デスクトップ通知 | `pomovue:notification:enabled` | true |
| サウンド通知 | `pomovue:notification:sound` | true |

### タブ間通知ロック (`usePomodoroInterval`)

複数タブが同時に開かれている場合、通知の重複発火を防ぐ。

- localStorage キー: `pomovue:notification:lock`
- TTL: 3000ms
- 最初にロックを取得したタブのみが通知を発火する

---

## 状態永続化とタブ間同期 (`usePomodoroHydration`)

### 永続化

- localStorage キー: `pomovue:pomodoro`
- `idle` 状態では localStorage からエントリーを削除
- ハイドレーション完了前（`isHydrated === false`）は書き込みをスキップ

### 初期復元

ページロード時に localStorage から状態を復元する。

1. `loadState()` で保存データを読み込む
2. `recalculateTimeRemaining()` で `startedAt` からの経過時間を再計算
3. 残り時間 > 0: そのまま復元してカウントダウン再開
4. 残り時間 <= 0 かつ `working`: `timeRemaining=0` で復元 + 完了モーダル表示
5. localStorage が空・破損: `initialState` のまま開始（破損時は toast で通知）

### タブ復帰時の再計算

- `visibilitychange` イベントで `visible` になった時
- `startedAt` からの経過時間で `timeRemaining` を再計算
- 一時停止中（`isPaused`）はスキップ

### タブ間同期

- `storage` イベントで他タブの変更を検知
- 同期データを `recalculateTimeRemaining` で再計算して適用
- `newValue` が null（他タブで削除）→ `initialState` にリセット
- 自タブが `idle` の場合、他タブからの `working`/`break` 同期は無視（リセット直後の上書き防止）
- 不正な JSON は無視

---

## カウントダウンとゼロ遷移 (`usePomodoroInterval`)

### インターバル制御

- `setInterval(1000ms)` で毎秒 `timeRemaining` をデクリメント
- 以下の状態ではインターバルを開始しない:
  - `status === "idle"`
  - `isPaused === true`
  - `startedAt === null`

### ゼロ到達時の処理

| 現在のステータス | 遷移先 | 追加アクション |
|----------------|--------|---------------|
| `working` | そのまま（モーダルで操作待ち） | 完了モーダル表示 + デスクトップ通知 + サウンド |
| `break` | `idle` | デスクトップ通知 + サウンド + toast |

### 復元時のゼロ到達（`isRestoredZeroRef`）

ハイドレーション復元で `timeRemaining=0` の状態が検出された場合:
- 完了モーダルは表示する
- 通知・サウンドはスキップ（復元時はユーザーがアクティブでない可能性があるため）

### 完了モーダル表示の effect

`useEffect` で以下の条件を満たす場合にモーダルを表示:
- `status === "working"` かつ `timeRemaining === 0`
- `showCompletionModal === false`（未表示）
- `isHydrated === true`

これにより、一時停止中や他タブでの復元でも確実にモーダルが表示される。

---

## Provider アーキテクチャ (`PomodoroProvider`)

### Hook 構成

Provider 内部で4つの専用フックを使用し、関心ごとに分離している。

```
PomodoroProvider
├── usePomodoroSession       → { sessionStartRef, autoRecord, updateFocusLevel }
├── usePomodoroNotification  → { fireNotification }
├── usePomodoroHydration     → { isHydrated }
├── usePomodoroInterval      → { clearTimer }
└── useWakeLock              → { requestWakeLock, releaseWakeLock }
```

| フック | 責務 |
|-------|------|
| `usePomodoroSession` | セッション完了時の TimeEntry 自動記録・集中度更新 |
| `usePomodoroNotification` | 通知設定を読み込み、Notification API / Audio API で通知を発火 |
| `usePomodoroHydration` | 初期復元・永続化・タブ復帰再計算・タブ間同期 |
| `usePomodoroInterval` | 1秒ごとのカウントダウン・ゼロ到達時のステータス遷移 |
| `useWakeLock` | Screen Wake Lock API で画面スリープ防止（作業中・休憩中） |

### ライフサイクル

```
1. 開始 (startPomodoro)
2. 一時停止 / 再開 (pausePomodoro / resumePomodoro)
3. 作業完了 → 自動記録 (autoRecord) → 集中度入力 (updateFocusLevel)
4. 休憩 (startBreak / skipBreak / extendBreak / shortenBreak)
5. 中断 (stopPomodoro → confirmInterruption)
```

### セッション完了リスナー (`onSessionComplete`)

- `sessionCompleteListenersRef` で登録されたコールバックを管理
- タイムエントリーの保存成功後に全リスナーを呼び出す
- 外部コンポーネント（タスクリスト等）がセッション完了を検知してデータを再取得するために使用

---

## ポモドーロ完了ワークフロー（autoRecord 詳細）

### 処理フロー

```
setInterval(1s)
  └─ setState(decrementTime)       ← 純粋な状態更新のみ
  └─ if (pendingZeroRef) {         ← ゼロ到達を検知
       handleZeroReached()         ← setState の外で副作用を実行
         ├─ setShowCompletionModal(true)
         ├─ fireNotification()
         └─ autoRecord(taskId, sessionCount)
               ├─ createTimeEntryMutation()  ← API 呼び出し
               ├─ setAutoRecordedEntryId()
               ├─ onSessionCompleteListeners → 外部の refetch トリガー
               ├─ setTodayPomodoroCount(+1)
               └─ setState(buildCompletedState)
     }
```

### 設計上の注意点

#### 1. setState 内で副作用を実行しない

React の `setState` updater 関数は純粋関数であるべき。API 呼び出し・通知・DOM 操作などの副作用は `setState` の外で実行する。

```typescript
// NG: setState 内で副作用を実行
setState((prev) => {
  autoRecord(); // ← 副作用
  return { ...prev, timeRemaining: 0 };
});

// OK: setState の外で副作用を実行
setState((prev) => decrementTime(prev));
if (pendingZeroRef.current) {
  handleZeroReached(); // ← setState の外
}
```

#### 2. Stale Closure の回避

`setInterval` 内のコールバックはクロージャにより古い `state` を参照する可能性がある。`autoRecord` は `taskId` と `sessionCount` を引数で受け取ることで、常に最新の値を使用する。

```typescript
// NG: クロージャの state.taskId は古い値の可能性がある
const autoRecord = useCallback(async () => {
  await createTimeEntryMutation({ taskId: state.taskId, ... });
}, [state.taskId]); // ← 再生成されるが setInterval 内では古い参照

// OK: 引数で最新の値を渡す
const autoRecord = useCallback(async (taskId: string, sessionCount: number) => {
  await createTimeEntryMutation({ taskId, ... });
}, []); // ← 安定した参照、useRef で最新版を保持
```

#### 3. スナップショットパターン

`setState` updater 内でゼロ到達を検知した時点の `taskId`・`sessionCount` をスナップショットに保存し、`setState` の外で使用する。

```typescript
const snapshotRef = { status, taskId, sessionCount };

setState((prev) => {
  const next = decrementTime(prev);
  if (didReachZero(prev, next)) {
    snapshotRef.taskId = prev.taskId;       // ← ゼロ到達時の最新値
    snapshotRef.sessionCount = prev.sessionCount;
  }
  return next;
});

// setState の外でスナップショットを使用
handleZeroReached(snapshotRef.taskId, snapshotRef.sessionCount);
```

#### 4. エラーハンドリング

`autoRecord` の Promise エラーは `.catch()` でユーザーに通知する。`void` キャストで握りつぶさない。

---

## タイムエントリー記録

| フィールド | 完了時 | 中断時 |
|-----------|--------|--------|
| taskId | 作業対象タスク | 作業対象タスク |
| startedAt | セッション開始時刻 | セッション開始時刻 |
| endedAt | 完了時刻 | 中断時刻 |
| durationMinutes | 設定の作業時間（25分） | 実際の経過時間（最低1分） |
| focusLevel | null（自動記録）→ 後から PATCH で更新可 | ユーザー選択（高/普通/低） |
| sessionType | "pomodoro" | "pomodoro" |
| completed | true | false |
| interruptionReason | null | ユーザー選択（external/self/meeting/other） |

---

## localStorage キー一覧

| キー | 用途 | 値の形式 |
|------|------|---------|
| `pomovue:pomodoro` | タイマー状態の永続化 | JSON（PomodoroState） |
| `pomovue:pomodoro-settings` | タイマー設定 | JSON（PomodoroSettings） |
| `pomovue:notification:enabled` | デスクトップ通知の ON/OFF | "true" / "false" |
| `pomovue:notification:sound` | サウンド通知の ON/OFF | "true" / "false" |
| `pomovue:notification:lock` | タブ間通知ロック | タイムスタンプ文字列 |

---

## テスト

### テストファイル一覧

| ファイル | テスト数 | カバー範囲 |
|---------|---------|-----------|
| `pomodoro-storage.test.ts` | — | localStorage 読み書き・再計算 |
| `usePomodoroInterval.test.ts` | 14 | カウントダウン・ガード条件・ゼロ遷移・clearTimer・復元時挙動 |
| `usePomodoroHydration.test.ts` | 12 | 初期復元・永続化・タブ間同期・異常系（不正JSON等） |
| `usePomodoroNotification.test.ts` | 8 | Notification API・Audio API・権限拒否・Autoplay制限 |
| `useNotificationSettings.test.ts` | 10 | 設定読み書き・requestPermission・未対応環境 |
| `usePomodoroKeyboard.test.ts` | 12 | Space/Escape キー・フォーム要素ガード・unmount クリーンアップ |

### テスト実行

```bash
npm run test                          # 全テストをウォッチモードで実行
npm run test:ci                       # CI 用（1回実行）
npx vitest run src/features/pomodoro-timer/  # ポモドーロ関連のみ実行
```

---

## サーバーサイド Push 通知（FCM）

### 概要

Firebase Cloud Messaging（FCM）を使用し、ブラウザタブが閉じている場合でもポモドーロ完了通知を受信できる。

### アーキテクチャ

```
ポモドーロ開始 → FCM トークン登録 + 通知スケジュール作成（API Route → DB）
                                         ↓
pg_cron（毎分） → Supabase Edge Function → FCM API → ブラウザに Push 通知
                                         ↓
                                   Service Worker で通知表示
```

### 通知の二重送信防止

- Phase 1（SW setTimeout）と Phase 3（FCM Push）の両方が通知タグ `pomovue-timer` を使用
- 同じタグの通知は上書きされるため、ユーザーには1回だけ表示される

### ライフサイクルとスケジュール同期

| アクション | 通知スケジュール |
|-----------|----------------|
| 開始 (`startPomodoro`) | FCM トークン登録 + スケジュール作成 |
| 一時停止 (`pausePomodoro`) | スケジュール削除 |
| 再開 (`resumePomodoro`) | 残り時間でスケジュール再作成 |
| 中断 / リセット (`resetTimer`) | スケジュール削除 |

### 関連テーブル

| テーブル | 用途 |
|---------|------|
| `fcm_tokens` | ユーザーごとの FCM トークン（userId + token でユニーク） |
| `pomodoro_schedules` | 通知予定時刻（pg_cron が毎分チェック） |

### Service Worker（`public/sw.js`）

- Firebase SDK（compat 版）を `importScripts` で読み込み
- メインスレッドから `postMessage` で Firebase Config を受信して初期化
- `onBackgroundMessage` で FCM Push 通知を受信・表示
- `push` イベントのフォールバックハンドラーも実装

---

## 既知の制限事項・今後の対応

| 項目 | 状態 | 備考 |
|------|------|------|
| タスクごとのポモドーロ見積もり数 | 未実装 | 今後実装予定 |
| 長い休憩（ロングブレイク） | 未実装 | 現在は短い休憩のみ |
| 作業時間・休憩時間のカスタマイズ | 未実装 | 現在は固定値（25分/5分） |
| タスク・ゴール削除時のアクティブセッション保護 | 対応済み | localStorage のポモドーロ状態をチェックし、実行中のタスク・ゴールの削除をブロック |

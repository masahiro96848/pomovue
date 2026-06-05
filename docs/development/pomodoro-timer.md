# ポモドーロタイマー仕様書

**更新日**: 2026-05-16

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
│   ├── sw-notification.ts           # Service Worker 通知予約・キャンセル
│   ├── push-subscription.ts         # FCM トークン登録ヘルパー
│   └── pomodoro-schedule.ts         # サーバーサイド通知スケジュール管理
├── components/
│   ├── client/
│   │   └── PomodoroTimer.tsx        # タイマー UI（Container）
│   └── ui/
│       ├── CircularProgress.tsx     # 円形プログレスバー
│       ├── CompactTimer.tsx         # ヘッダー内コンパクトタイマー
│       ├── ExpandedPanel.tsx        # クリック展開パネル
│       ├── PomodoroStartButton.tsx  # 開始ボタン
│       ├── PomodoroCompletionModal.tsx  # 作業完了モーダル
│       └── InterruptionModal.tsx    # 中断モーダル
├── constants/
│   ├── pomodoro-settings.ts         # タイマー設定値（WORK_MINUTES, SHORT_BREAK_MINUTES）
│   ├── notification.ts              # 通知メッセージ定義
│   └── break-tips.ts               # 休憩チップ・作業メッセージ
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
    │   ├── usePomodoroNotification.ts  # デスクトップ通知・サウンド発火・SW通知予約
    │   ├── usePomodoroNotification.test.ts
    │   ├── usePomodoroRecovery.ts      # クロスコンテキスト記録（URL パラメータ経由）
    │   ├── usePomodoroRecovery.test.ts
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
- バックグラウンド Push 用のスケジュールを作成（`usePomodoroSchedule.scheduleSessionEnd`）
  - `POST /api/pomodoro-schedules` に `notifyAt`（= 作業終了時刻）を登録 → Worker の Cron が時刻到来時に FCM Push 送信
  - 通知 ON かつブラウザ権限 granted のときのみ実行（best-effort / fire-and-forget。失敗してもタイマーは継続）

### 2. 作業中（working）

- カウントダウンタイマーが表示される
- ヘッダーにコンパクトタイマー（`CompactTimer`）、クリックで展開パネル（`ExpandedPanel`）を表示
- 操作可能なアクション:
  - **一時停止** (`pausePomodoro`): `startedAt` を null にして経過時間を固定（Push スケジュールを削除）
  - **再開** (`resumePomodoro`): 経過時間を保持したまま `startedAt` を再設定（残り時間で Push スケジュールを再作成）
  - **やめる（中断）** (`stopPomodoro`): 作業を途中で終了 → 中断モーダルへ（`resetTimer` 経由で Push スケジュールを削除）
- Push スケジュールの作成・削除（`DELETE /api/pomodoro-schedules`）はいずれも通知 ON + 権限 granted 時のみ、best-effort で行う

### 3. 作業完了（タイマーが 0 に到達）

- **タイムエントリーの自動記録**は2経路で保証される（詳細は「タイムエントリー自動記録アーキテクチャ」セクション参照）
  - 経路1（クライアント）: `autoRecord` で即座に記録（ベストエフォート）
  - 経路2（サーバー）: Cloudflare Cron Triggers + Worker handler（`ensureTimeEntry`）で確実に記録（最終保証）
  - DB ユニーク制約 `(userId, taskId, startedAt)` で二重記録を防止
- 完了モーダル（`PomodoroCompletionModal`）が表示される
- 紙吹雪（confetti）エフェクトで達成感を演出
- デスクトップ通知 + サウンドで完了を通知
- ユーザーは集中度（高 / 普通 / 低）を任意で選択
  - 選択すると自動記録済みの TimeEntry に `PATCH` で集中度を更新（`updateFocusLevel`）
- 60秒以内に選択しない場合は自動で次のステップ（休憩提案画面）に遷移する（記録は完了済み）
- `sessionCount` がインクリメントされ、ステータスが `idle` に戻る
- **休憩は自動開始しない** — ユーザーが任意で選択する

### 4. 休憩の選択（完了後）

完了モーダルで集中度を選択した後（または60秒経過で自動遷移した後）、休憩提案画面を表示する:

- **「休憩する」ボタン** (`startBreak`): `dismissCompletionModal()` → 休憩タイマー（5分）を開始
- **「閉じる」ボタン** (`dismissCompletionModal`): WORKING + timeRemaining=0 の場合は IDLE に遷移

### 5. 休憩中（break）

- 休憩タイマーがカウントダウンする
- 操作可能なアクション:
  - **休憩を終了** (`stopBreak`): 休憩を手動で終了 → `idle` に遷移（SW 通知キャンセル + FCM スケジュール削除）
- 休憩チップ（ストレッチ、水分補給などのヒント）を ExpandedPanel に表示

### 6. 休憩終了（タイマーが 0 に到達）

- ステータスが `idle` に戻る
- デスクトップ通知 + サウンドで休憩終了を通知
- toast 通知で「次のポモドーロを始めましょう。」と表示
- **自動で次の作業は開始しない**

### 7. 中断フロー

作業中に「やめる」を押した場合:

- タイマーを `resetTimer()` で IDLE にリセットし、中断時の情報を `interruptionStateRef` に保存
- 中断モーダル（`InterruptionModal`）が表示される
- 経過時間（分）を表示
- UI 構成:
  - **作業時間を記録する**: トグルで ON/OFF（5分未満はデフォルト OFF、5分以上はデフォルト ON）
  - トグルが ON の場合のみ以下が表示される:
    - **集中度**: 高 / 普通 / 低（デフォルト: 低）
    - **中断理由**（任意）: 割り込み(`external`) / 自己中断(`self`) / 会議(`meeting`) / その他(`other`)
  - **「終了」ボタン**: `confirmInterruption(saveEntry, reason, focusLevel)` を呼ぶ
    - `saveEntry=true`: タイムエントリーを API に記録（`completed: false`）+ toast 成功
    - `saveEntry=false`: 記録せず終了 + toast 通知
- 中断後は `idle` に戻る（`resetTimer` で既にリセット済み）

---

## キーボードショートカット (`usePomodoroKeyboard`)

| キー | 状態 | アクション |
|------|------|-----------|
| Space | `working` + 実行中 | 一時停止 |
| Space | `working` + 一時停止中 | 再開 |
| Escape | `working` | 中断（やめる）→ 中断モーダル表示 |

- `INPUT`, `TEXTAREA`, `SELECT`, `contentEditable` 要素にフォーカス中は無効

---

## 通知システム

### 通知の2経路アーキテクチャ

通知は2つの独立した経路で配信され、デバイス状態に応じて適切な経路が機能する。

```
経路A（即時通知）: setInterval でゼロ検知 → usePomodoroNotification → SW showNotification()
経路B（FCM Push）: Cloudflare Cron Triggers → Worker handler → FCM v1 API → SW push イベント

両経路とも通知タグ `pomovue-timer` を使用 → 同一デバイスでは1回だけ表示
```

### デバイス状態別の通知動作

#### PC（デスクトップブラウザ）

| # | 状態 | 経路A（即時通知） | 経路B（FCM Push） | 結果 |
|---|------|-----------------|------------------|------|
| 1 | タブがアクティブ | `setInterval` が正常動作 → SW `showNotification()` | Cron Triggers で Push 送信 | タグ上書きで **1回表示** |
| 2 | 別タブを表示中 | `setInterval` はスロットルされるが動作 → SW 通知 | Push 送信 | タグ上書きで **1回表示** |
| 3 | ブラウザが最小化 | `setInterval` がスロットルされる場合あり | Push 送信 → SW `push` イベント | **1回表示** |
| 4 | ブラウザ完全終了 | 経路A 不可（JS 実行なし） | Push 送信 → OS が SW を起動 | **FCM のみで1回表示** |

#### Android（Chrome）

| # | 状態 | 経路A（即時通知） | 経路B（FCM Push） | 結果 |
|---|------|-----------------|------------------|------|
| 1 | ブラウザタブがフォアグラウンド | `setInterval` 正常動作 → SW 通知 | Push 送信 | タグ上書きで **1回表示** |
| 2 | 同じブラウザ内の別タブ | `setInterval` がスロットルされるが概ね動作 | Push 送信 | タグ上書きで **1回表示** |
| 3 | ホーム画面 / 別アプリ使用中 | `setInterval` は OS により凍結される可能性が高い | Push 送信 → OS が SW を起動 | **FCM のみで1回表示** |
| 4 | 画面オフ / スリープ | 経路A 不可（ブラウザプロセス凍結） | Push 送信 → OS レベルで受信 | **FCM のみで1回表示** |
| 5 | ブラウザが OS に kill された | 経路A 不可 | Push 送信 → OS が Chrome の SW を起動 | **FCM のみで1回表示** |

**注意**: バッテリー最適化設定で Chrome がバックグラウンドで制限される端末がある。設定 > アプリ > Chrome > バッテリー > 「制限なし」を推奨。

#### iOS（Safari / PWA）

| # | 状態 | 経路A（即時通知） | 経路B（FCM Push） | 結果 |
|---|------|-----------------|------------------|------|
| 1 | Safari タブがフォアグラウンド | `setInterval` 正常動作 → SW 通知 | Push 送信 | タグ上書きで **1回表示** |
| 2 | Safari 内の別タブ | `setInterval` がスロットル → 遅延あり | Push 送信 | **1回表示**（遅延の可能性あり） |
| 3 | ホーム画面 / 別アプリ使用中（Safari） | 経路A 不可（Safari の SW は即座に凍結） | **Safari では Web Push 非対応** | **通知なし** |
| 4 | ホーム画面 / 別アプリ使用中（PWA） | 経路A 不可 | Push 送信 → OS が PWA の SW を起動 | **FCM のみで1回表示** |
| 5 | 画面オフ / スリープ（Safari） | 経路A 不可 | **Safari では Web Push 非対応** | **通知なし** |
| 6 | 画面オフ / スリープ（PWA） | 経路A 不可 | Push 送信 → OS レベルで受信 | **FCM のみで1回表示** |

**重要**: iOS Safari では Web Push 通知を受信できない（iOS 16.4+ でも PWA としてホーム画面に追加した場合のみ対応）。Safari のみのユーザーはブラウザを離れると通知が届かない。

### 通知の重複防止メカニズム

通知が1デバイスにつき1回だけ届くことを保証するために、3層の防止策を実装している。

#### 1. 通知タグによる上書き（デバイス単位）

```
sw.js / FCM Push ともに tag: "pomovue-timer" を指定
→ 同じタグの通知は OS レベルで上書きされる
→ 経路A と経路B が同時に届いても、ユーザーには1回だけ表示
```

- `renotify: false` を指定しているため、上書き時にサウンド・振動は再発火しない
- これにより「経路A で通知済み → 経路B が到着」のケースでも通知が二重に鳴らない

#### 2. タブ間ロック（同一ブラウザの複数タブ間）

```
localStorage ベースの TTL 付きロック
→ 最初にロックを取得したタブのみが通知発火・自動記録を実行
```

| ロック種別 | localStorage キー | TTL | 用途 |
|-----------|------------------|-----|------|
| 通知ロック | `pomovue:notification:lock` | 3000ms | `fireNotification()` の実行権 |
| 自動記録ロック | `pomovue:auto-record:lock` | 5000ms | `autoRecord()` の実行権 |

#### 3. タブ内の重複防止（同一タブ内）

```
Ref ベースのフラグで1回限りの実行を保証
→ notificationFiredRef / autoRecordFiredRef が true なら2回目はスキップ
```

#### 4. FCM 通知の送信先（開始デバイス限定）

```
startPomodoro 時に registerPushSubscription() で取得した FCM トークン ID を
createPomodoroSchedule() の fcmTokenId 引数に渡す
→ Worker handler は開始デバイスにのみ Push を送信
→ スマホで開始 → スマホに通知、PC で開始 → PC に通知
→ fcmTokenId が null または削除済みの場合は通知しない（記録はサーバーが保証）
```

### デスクトップ通知 (`usePomodoroNotification`)

Service Worker 対応ブラウザでは SW 経由で `showNotification()` を使用し、
バックグラウンドタブやフルスクリーンでも通知が届く。
SW 未対応ブラウザではフォールバックで `new Notification()` を使用する。

| イベント | 通知タイトル | 通知本文 |
|---------|-------------|---------|
| 作業完了 | 「ポモドーロ完了！」 | 「お疲れさまでした。集中度を記録しましょう。」 |
| 休憩終了 | 「休憩終了！」 | 「次のポモドーロを始めましょう。」 |

- 通知クリックでウィンドウにフォーカスし通知を閉じる
- Notification API 未対応・権限拒否の場合は通知をスキップ

### サウンド通知

- `/sounds/complete.wav` を再生
- Autoplay 制限でブロックされた場合は無視
- サウンドは経路A（即時通知）でのみ再生される（FCM Push ではブラウザのデフォルト通知音）

### 通知設定 (`useNotificationSettings`)

| 設定項目 | localStorage キー | デフォルト |
|---------|------------------|-----------|
| デスクトップ通知 | `pomovue:notification:enabled` | true |
| サウンド通知 | `pomovue:notification:sound` | true |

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

### 復元時のゼロ到達

ハイドレーション復元で `timeRemaining=0` の状態が検出された場合:
- `setInterval` を開始せず、即座に `handleTimerZeroReached` を呼び出す
- 完了モーダルは表示する
- 自動記録（TimeEntry 作成）は実行する（ユニーク制約により二重記録は防止される）
- 通知・サウンドはスキップ（復元時はユーザーがアクティブでない可能性があるため）
- モバイルではインターバルの1秒待ちの間にタブが中断される可能性があるため、即座処理で確実性を高める

### 完了モーダル表示の effect

`useEffect` で以下の条件を満たす場合にモーダルを表示:
- `status === "working"` かつ `timeRemaining === 0`
- `showCompletionModal === false`（未表示）
- `isHydrated === true`

これにより、一時停止中や他タブでの復元でも確実にモーダルが表示される。

---

## Provider アーキテクチャ (`PomodoroProvider`)

### Hook 構成

Provider 内部で5つの専用フックを使用し、関心ごとに分離している。

```
PomodoroProvider
├── usePomodoroSession       → { sessionStartRef, autoRecord, updateFocusLevel }
├── usePomodoroNotification  → { fireNotification, scheduleNotification, cancelScheduledNotification }
├── usePomodoroHydration     → { isHydrated }
├── usePomodoroInterval      → { clearTimer }
├── usePomodoroRecovery      → void（URL パラメータからクロスコンテキスト記録）
└── useWakeLock              → { requestWakeLock, releaseWakeLock }
```

| フック | 責務 |
|-------|------|
| `usePomodoroSession` | セッション完了時の TimeEntry 自動記録・集中度更新 |
| `usePomodoroNotification` | SW/Notification API で通知発火・予約・キャンセル + Audio API でサウンド再生 |
| `usePomodoroHydration` | 初期復元・永続化・タブ復帰再計算・タブ間同期 |
| `usePomodoroInterval` | 1秒ごとのカウントダウン・ゼロ到達時のステータス遷移 |
| `usePomodoroRecovery` | FCM 通知タップ経由のクロスコンテキスト記録（URL パラメータ → TimeEntry 作成） |
| `useWakeLock` | Screen Wake Lock API で画面スリープ防止（作業中・休憩中） |

### ライフサイクル

```
1. 開始 (startPomodoro)
2. 一時停止 / 再開 (pausePomodoro / resumePomodoro)
3. 作業完了 → 自動記録 (autoRecord) → 集中度入力 (updateFocusLevel)
4. 完了モーダル閉じる (dismissCompletionModal)
5. 休憩 (startBreak / stopBreak)
6. 中断 (stopPomodoro → confirmInterruption / dismissInterruptionModal)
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
               ├─ createTimeEntryMutation()  ← API 呼び出し（制約違反はサイレント無視）
               ├─ setAutoRecordedEntryId()
               ├─ onSessionCompleteListeners → 外部の refetch トリガー
               ├─ setTodayPomodoroCount(+1)
               └─ setState(buildCompletedState)
     }
```

**重要**: タイマー完了時に `deletePomodoroSchedule()` は呼ばない。スケジュールを残すことで、Worker handler（Cron Triggers）が確実に TimeEntry を作成できる（サーバー保証）。スケジュールの削除は一時停止・中断・リセット時のみ行う。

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
| `pomovue:notification:lock` | タブ間通知ロック | タイムスタンプ文字列（TTL: 3000ms） |
| `pomovue:auto-record:lock` | タブ間自動記録ロック | タイムスタンプ文字列（TTL: 5000ms） |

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
| `usePomodoroRecovery.test.ts` | 7 | URL パラメータ検出・TimeEntry 作成・二重記録防止・sessionStorage |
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
ポモドーロ開始 → FCM トークン登録 + 通知スケジュール作成（API（Hono）→ DB）
                                         ↓
Cloudflare Cron Triggers（毎分） → Worker handler → FCM v1 API → ブラウザに Push 通知
                                         ↓
                                   Service Worker で通知表示
```

### 通知の重複防止

通知の重複防止メカニズムの詳細は「通知システム > 通知の重複防止メカニズム」セクションを参照。

- 通知タグ `pomovue-timer`（`renotify: false`）で同一デバイスの上書き
- タブ間ロック + Ref フラグで経路A の重複防止
- `fcmTokenId` 指定で開始デバイスのみに Push 送信（他デバイスへの不要通知を防止）

### ライフサイクルとスケジュール同期

| アクション | 通知スケジュール |
|-----------|----------------|
| 開始 (`startPomodoro`) | `scheduleSessionEnd(taskId, sessionStart, notifyAt)` → 内部で `registerPushSubscription()` が開始デバイスのトークンを upsert → その DB ID を `createPomodoroSchedule(..., fcmTokenId)` に渡す |
| 一時停止 (`pausePomodoro`) | `clearSchedule()` でスケジュール削除 |
| 再開 (`resumePomodoro`) | `scheduleSessionEnd(taskId, sessionStart, notifyAt)` で再作成（毎回 `registerPushSubscription()` を呼ぶため最新トークン ID になり stale を避ける） |
| **作業完了（タイマー0到達）** | **スケジュールを削除しない** — Cron（Worker scheduled）が TimeEntry 作成 + FCM 通知を保証 |
| 中断 / リセット (`resetTimer`) | `clearSchedule()` |

### 関連テーブル

| テーブル | 用途 |
|---------|------|
| `fcm_tokens` | ユーザーごとの FCM トークン（userId + token でユニーク） |
| `pomodoro_schedules` | 通知予定時刻（Cron Triggers が毎分チェック） |

### Service Worker（`public/sw.js`）

- Firebase SDK（compat 版）を `importScripts` で読み込み
- メインスレッドから `postMessage` で Firebase Config を受信して初期化
- `onBackgroundMessage` で FCM Push 通知を受信・表示
- `push` イベントのフォールバックハンドラーも実装

---

## 既知の制限事項・今後の対応

| 項目 | 状態 | 備考 |
|------|------|------|
| iOS Safari でバックグラウンド通知が届かない | プラットフォーム制限 | Safari は Web Push 非対応。PWA としてホーム画面に追加すれば iOS 16.4+ で対応 |
| Android バッテリー最適化による通知遅延 | プラットフォーム制限 | 一部端末で Chrome がバックグラウンド制限される。「バッテリー制限なし」設定が必要 |
| 長い休憩（ロングブレイク） | 未実装 | 現在は短い休憩のみ |
| 作業時間・休憩時間のカスタマイズ | 未実装 | 現在は固定値（25分/5分） |
| 休憩時間の延長・短縮 | 未実装 | ExpandedPanel に時間調整ボタンを追加予定 |
| BREAK 中の Escape キー | 未対応 | `stopPomodoro` の WORKING ガードにより無効。UI ボタンで代替 |
| タスク・ゴール削除時のアクティブセッション保護 | 対応済み | localStorage のポモドーロ状態をチェックし、実行中のタスク・ゴールの削除をブロック |

---

## タイムエントリー自動記録アーキテクチャ

### 設計原則

**サーバー（Worker handler / Cron Triggers）が記録の最終保証を担い、クライアントは即時記録で UX を向上させる。**
二重記録は DB ユニーク制約で物理的に防止し、制約違反はエラーとして扱わない。

### 記録の2経路

| 経路 | 実行タイミング | 役割 |
|------|-------------|------|
| クライアント `autoRecord` | タイマー0到達（即座） | 即時記録で UX 向上（ベストエフォート） |
| サーバー `ensurePomodoroTimeEntry` | Cron Triggers → Worker scheduled（最大1分後） | 確実な記録保証（最終防衛線） |

### フロー図

```
【ポモドーロ開始】
  クライアント → createPomodoroSchedule(taskId, notifyAt, sessionStart, fcmTokenId)
  DB: pomodoro_schedules に保存

【25分経過】

  ┌─ クライアント（即時・ベストエフォート）──────────────────┐
  │ タイマー0到達                                            │
  │   → autoRecord: TimeEntry INSERT を試みる                │
  │     → 成功: entryId を取得 → モーダルで集中度設定可能    │
  │     → 制約違反: サーバーが先に記録済み → サイレント無視   │
  │     → ネットワークエラー: サーバーが後で記録 → サイレント │
  │   → 完了モーダル表示                                     │
  │   → スケジュールは削除しない（サーバー保証のため）        │
  └─────────────────────────────────────────────────────────┘

  ┌─ サーバー（保証・最大1分後）─────────────────────────────┐
  │ Cron Triggers → Worker scheduled                         │
  │   → ensurePomodoroTimeEntry:                             │
  │       INSERT ... ON CONFLICT (user_id, task_id, started_at) │
  │       DO NOTHING → 既存 id を SELECT で取得              │
  │   → FCM 通知送信（entryId 付き）→ 開始デバイスへ        │
  │   → pomodoro_schedules.notified = true                   │
  └─────────────────────────────────────────────────────────┘

  ┌─ 通知タップ（どのデバイスでも）─────────────────────────┐
  │ SW notificationclick                                     │
  │   → navigate("/tasks?pomodoroEntryId=xxx")               │
  │   → postMessage({ type: "POMODORO_RECOVERY", entryId })  │
  │   → usePomodoroRecovery: entryId でモーダル表示          │
  │   → 集中度を PATCH で記録                                │
  └─────────────────────────────────────────────────────────┘
```

### 二重記録防止

| レイヤー | 仕組み | 役割 |
|---|---|---|
| **DB ユニーク制約** | `uniqueIndex("uq_time_entry_session").on(userId, taskId, startedAt)` | 物理的に2件目の INSERT を防止（最終防衛線） |
| クライアント Ref | `autoRecordedEntryIdRef` | 同一タブ内の重複呼び出しを防止 |
| クライアント localStorage | `acquireAutoRecordLock`（TTL: 5秒） | 同一ブラウザの複数タブ間の重複を防止 |

**制約違反時の挙動**: クライアント・サーバーともにエラーを表示せず、サイレントに処理する。

### デバイス別シナリオ

| シナリオ | autoRecord | ensureTimeEntry | 記録 | モーダル |
|---|---|---|---|---|
| 同一デバイス（タブアクティブ） | 成功（即座） | 既存を検出 → スキップ | 1件 | 即座に表示 |
| 同一デバイス（タブバックグラウンド） | 成功 or 失敗 | 成功（フォールバック） | 1件 | タブ復帰で表示 |
| クロスコンテキスト（Chrome → PWA） | PWA 側では実行されない | 成功 | 1件 | 通知タップで表示 |
| 開始デバイスで通知タップ | 成功（即座） | 既存を検出 → スキップ | 1件 | 通知タップでもモーダル表示可 |
| autoRecord 失敗 + サーバー成功 | 失敗（サイレント） | 成功 | 1件 | 通知タップで表示 |
| autoRecord + サーバーほぼ同時 | 一方が制約違反 | 一方が制約違反 | 1件 | 正常 |

### クロスコンテキスト記録（`usePomodoroRecovery`）

FCM 通知タップ経由で、**どのデバイスでも**完了モーダルを表示し集中度を記録できる。

TimeEntry はサーバー（Worker handler）が作成済みのため、`usePomodoroRecovery` は **記録の作成は行わず、モーダル表示のみ** を担当する。

#### 受信経路（2経路）

| 経路 | トリガー | 用途 |
|---|---|---|
| 経路A: URL パラメータ | `client.navigate("/tasks?pomodoroEntryId=xxx")` | navigate 成功時 |
| 経路B: SW postMessage | `client.postMessage({ type: "POMODORO_RECOVERY", entryId })` | iOS PWA で navigate が効かない場合のフォールバック |

#### モーダル表示の重複防止（3レイヤー）

| レイヤー | 対策 | シナリオ |
|---|---|---|
| `sessionStartRef` 比較 | 同じ sessionStart → スキップ | 同一デバイスで autoRecord 済み |
| `processedRef` | 同一 entryId のタブ内重複を防止 | ブラウザバックや再レンダリング |
| `sessionStorage` | 処理済み entryId を記録 | PWA 再起動後の同通知再タップ |

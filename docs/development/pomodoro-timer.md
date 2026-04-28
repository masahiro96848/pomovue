# ポモドーロタイマー仕様書

**更新日**: 2026-04-28

---

## ファイル構成

```
src/features/pomodoroTimer/
├── context/
│   ├── PomodoroContext.tsx        # Context 作成 + 型定義 + initialState
│   └── PomodoroProvider.tsx       # Provider 本体（hooks・effects・コールバック）
├── lib/
│   └── pomodoro-storage.ts        # localStorage 操作（loadState, saveState, recalculateTimeRemaining）
├── components/
│   └── client/
│       ├── PomodoroTimer.tsx      # タイマー UI
│       ├── PomodoroStartButton.tsx
│       ├── PomodoroCompletionModal.tsx
│       └── InterruptionModal.tsx
├── constants/
│   ├── pomodoro-settings.ts       # 設定の読み書き
│   └── break-tips.ts             # 休憩チップ
└── hooks/
    ├── usePomodoro.ts             # Context の消費フック
    ├── usePomodoroKeyboard.ts     # キーボードショートカット
    ├── query/
    │   └── useGetTodayTasks.ts
    └── mutation/
        └── useCreateTimeEntry.ts
```

---

## 基本コンセプト

ポモドーロ・テクニックに基づき、集中作業と休憩を繰り返すことで生産性を高める。
ユーザーが主体的にリズムをコントロールできることを重視する。

---

## タイマー設定（デフォルト値）

| 項目 | デフォルト | 設定変更 |
|------|-----------|----------|
| 作業時間 | 25分 | 可（設定画面） |
| 短い休憩 | 5分 | 可（設定画面） |
| 長い休憩 | 15分 | 可（設定画面） |
| ロングブレイクまでのセッション数 | 4 | 可（設定画面） |
| 週間ポモドーロ目標 | 20 | 可（設定画面） |

設定は localStorage (`pomovue:pomodoro-settings`) に保存される。

---

## ステータス遷移

```
idle → working → idle
                  ↑ 完了モーダルで集中度を選択して記録完了
                  ↑ ユーザーが任意で休憩を開始できる

idle → working → (中断) → idle
                  ↑ 中断モーダルで記録有無・理由を選択

idle → short_break / long_break → idle
       ↑ 完了後にユーザーが「休憩する」を選択した場合のみ遷移
```

### ステータス一覧

| ステータス | 説明 |
|-----------|------|
| `idle` | 待機状態。タスクを選んでポモドーロを開始できる |
| `working` | 作業中。タイマーがカウントダウンしている |
| `short_break` | 短い休憩中（デフォルト5分） |
| `long_break` | 長い休憩中（デフォルト15分） |

---

## フロー詳細

### 1. ポモドーロ開始

- ダッシュボードの「今日」カラムのタスクリストから対象タスクを選択
- タスクカードの開始ボタンを押すとタイマーが `working` に遷移
- `sessionCount` は 0 から開始

### 2. 作業中（working）

- カウントダウンタイマーが表示される
- ヘッダーにコンパクトタイマー、クリックで展開パネルを表示
- 操作可能なアクション:
  - **一時停止**: タイマーを停止（`startedAt` を null にして経過時間を固定）
  - **再開**: 一時停止から復帰
  - **やめる（中断）**: 作業を途中で終了 → 中断モーダルへ

### 3. 作業完了（タイマーが 0 に到達）

- 完了モーダルが表示される
- 紙吹雪（confetti）エフェクトで達成感を演出
- ユーザーは集中度（高 / 普通 / 低）を選択
- 60秒以内に選択しない場合は「普通」で自動記録
- 集中度選択後:
  - タイムエントリーが API に記録される（completed: true）
  - `sessionCount` がインクリメントされる
  - ステータスが `idle` に戻る
  - **休憩は自動開始しない** — ユーザーが任意で選択する

### 4. 休憩の選択（完了後）

完了モーダルで集中度を選択した後、以下の選択肢を提示する:

- **「休憩する」ボタン**: 休憩タイマーを開始
  - `sessionCount` が `sessionsBeforeLongBreak` に到達 → 長い休憩
  - それ以外 → 短い休憩
- **モーダルを閉じる / 何もしない**: そのまま `idle` 状態になる
  - 次のタスクを自由に選んで開始できる

### 5. 休憩中（short_break / long_break）

- 休憩タイマーがカウントダウンする
- 操作可能なアクション:
  - **スキップ**: 休憩を途中で終了 → `idle` に遷移
  - **-2分**: 休憩時間を2分短縮（最低60秒）
  - **+5分**: 休憩時間を5分延長
  - **やめる**: 休憩を終了 → `idle` に遷移
- 休憩チップ（ストレッチ、水分補給などのヒント）を表示

### 6. 休憩終了（タイマーが 0 に到達）

- ステータスが `idle` に戻る
- **自動で次の作業は開始しない**
- ユーザーはタスクリストから次のタスクを選んでポモドーロを開始する

### 7. 中断フロー

作業中に「やめる」を押した場合:

- 中断モーダルが表示される
- 経過時間（分）を表示
- 選択肢:
  - **作業時間を記録する**: トグルで ON/OFF（5分未満はデフォルト OFF）
  - **中断理由**: 割り込み / 自己中断 / 会議 / その他
  - **「記録して終了」**: タイムエントリーを API に記録（focusLevel: "low", completed: false）
  - **「記録しない」**: 記録せず終了
- 中断後は `idle` に戻る

---

## セッションカウント

- 1つのタスクに対して 1〜4 のポモドーロセッションがある
- `sessionCount` は作業完了ごとにインクリメント
- `sessionsBeforeLongBreak`（デフォルト4）に到達すると長い休憩を提案
- ロングブレイク後に `sessionCount` は 0 にリセット
- タスクごとのポモドーロ見積もり数は今後の実装予定

---

## 状態永続化

- ポモドーロ状態は localStorage (`pomovue:pomodoro`) に保存
- ページリロード・タブ復帰時に状態を復元
- `idle` 状態では localStorage からエントリーを削除
- タブがバックグラウンドから復帰した際、`startedAt` からの経過時間で `timeRemaining` を再計算

---

## タイムエントリー記録

| フィールド | 完了時 | 中断時 |
|-----------|--------|--------|
| taskId | 作業対象タスク | 作業対象タスク |
| goalId | タスクに紐づくゴール | タスクに紐づくゴール |
| startedAt | セッション開始時刻 | セッション開始時刻 |
| endedAt | 完了時刻 | 中断時刻 |
| durationMinutes | 設定の作業時間 | 実際の経過時間 |
| focusLevel | ユーザー選択（high/medium/low） | "low" 固定 |
| sessionType | "pomodoro" | "pomodoro" |
| completed | true | false |
| interruptionReason | null | ユーザー選択（任意） |

---

## 既知の制限事項・今後の対応

| 項目 | 状態 | 備考 |
|------|------|------|
| タスクごとのポモドーロ見積もり数 | 未実装 | 今後実装予定 |
| 複数タブでの状態同期 | 未対応 | StorageEvent での同期を検討 |
| 通知（ブラウザ通知・サウンド） | 対象外 | 本ドキュメントのスコープ外 |
| タスク・ゴール削除時のアクティブセッション保護 | 対応済み | フロントエンド側で localStorage のポモドーロ状態をチェックし、実行中のタスク・ゴールの削除をブロック |

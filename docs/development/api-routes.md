# API Routes 設計

**更新日**: 2026-05-13

---

## 概要

Next.js App Router の Route Handlers（`app/api/`）でバックエンド API を構築する。

---

## ディレクトリ構成

シンプルな CRUD は route.ts に直接記述する。認証ロジックなどの共有処理は `src/lib/` に配置する。

```
src/app/api/
├── auth/
│   ├── signup/
│   │   └── route.ts           # POST /api/auth/signup
│   ├── login/
│   │   └── route.ts           # POST /api/auth/login
│   ├── logout/
│   │   └── route.ts           # POST /api/auth/logout
│   └── callback/
│       └── route.ts           # GET /api/auth/callback（OAuth コールバック）
├── goals/
│   ├── route.ts               # GET / POST
│   ├── tree/
│   │   └── route.ts           # GET（ゴール → タスクのツリー取得）
│   └── [id]/
│       └── route.ts           # GET / PATCH / DELETE
├── settings/
│   ├── profile/
│   │   └── route.ts           # GET / PATCH
│   ├── password/
│   │   └── route.ts           # PATCH
│   └── account/
│       └── route.ts           # DELETE
├── tasks/
│   ├── route.ts               # GET / POST
│   ├── kanban/
│   │   └── route.ts           # GET（カンバン用タスク取得）
│   └── [id]/
│       └── route.ts           # GET / PATCH / DELETE
├── insights/
│   ├── route.ts               # GET（インサイト集計）
│   └── streak/
│       └── route.ts           # GET（ストリーク取得）
├── time-entries/
│   ├── route.ts              # GET / POST
│   └── [id]/
│       └── route.ts          # PATCH
├── push-subscriptions/
│   └── route.ts               # POST / DELETE（FCM トークン管理）
├── pomodoro-schedules/
│   └── route.ts               # POST / DELETE（Push 通知スケジュール管理）
└── weekly-reviews/
    ├── route.ts               # GET（一覧 + 自動生成）
    ├── readiness/
    │   └── route.ts           # GET（振り返り準備状況）
    └── [id]/
        ├── route.ts           # GET / PATCH
        └── stats/
            └── route.ts       # GET（曜日別・ゴール別統計）
```

---

## セキュリティ

### レートリミット

`src/lib/rate-limit.ts` でインメモリのレートリミッターを実装し、`proxy.ts`（Next.js 16 Proxy）で API リクエストに適用する。

| 対象 | 制限 | キー |
|------|------|------|
| 認証エンドポイント (`/api/auth/*`) | 5回/分 | IP アドレス |
| 一般 API (`/api/*`) | 60回/分 | IP アドレス |

超過時は `429 Too Many Requests` を返す。

### セキュリティヘッダー

`next.config.ts` で全ページに以下のヘッダーを設定:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### 認可（userId フィルタ）

全ての CRUD 操作で `where` 句に `userId` を含め、他ユーザーのリソースへのアクセスを防止する。

### CSRF 保護

Supabase Auth の Cookie は `SameSite=Lax` が設定されており、クロスサイトからの POST リクエストに対する CSRF 保護が有効。

---

## 設計方針

1. **RESTful** — リソース単位で URL を設計する
2. **薄い Route Handler** — `route.ts` は HTTP concern（認証・バリデーション・レスポンス整形）のみ。集計・トランザクション・複雑な DB 操作は `src/server/_logic/{domain}/` に抽出する
3. **認証** — `src/lib/api-auth.ts` の `requireAuth()` ヘルパーで認証チェック。未認証時は `AppError` をスローし `handleApiError` が 401 レスポンスに変換
4. **バリデーション** — `src/external/dto/` の Zod スキーマで入力検証
5. **エラーレスポンス** — `src/lib/api-response.ts` で統一フォーマット
6. **パス定数** — `src/constants/api-routes.ts` で API パスを一元管理

### リクエストの流れ

```
ブラウザ
  → Route Handler （src/app/api/.../route.ts）
    ├ 認証（requireAuth）
    ├ バリデーション（Zod safeParse）
    ├ ロジック呼び出し（src/server/_logic/{domain}/*）
    └ レスポンス整形 + Cache-Control 適用
```

### `_logic/` の配置

```
src/server/_logic/
├── insights/
│   └── streak/
│       ├── fetch-active-days.ts
│       └── fetch-weekly-progress.ts
├── weekly-reviews/
│   ├── aggregate-week-stats.ts
│   └── aggregate-week-summary.ts
└── ...
```

**ポイント**:
- HTTP 層（Next.js Route Handler）と分離されているため、**Hono など別フレームワークへの移行時に `_logic/` は無変更で再利用可能**
- `_logic` 関数は **第 1 引数で `PrismaClient` を受け取る**（インポートではなく注入）。これにより Hono の context 経由の Prisma にも対応可能
- 命名: `fetch-*` / `aggregate-*` / `upsert-*` / `compute-*` のように動詞接頭辞で意図を明示

### レスポンス形式

```json
// 成功
{ "data": { ... } }

// エラー
{ "error": { "code": "not_found", "message": "..." } }

// バリデーションエラー
{ "error": { "code": "validation_error", "message": "...", "details": { "field": ["..."] } } }
```

---

## エンドポイント一覧

### 認証（`/api/auth`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/auth/signup` | 新規登録 | 不要 |
| POST | `/api/auth/login` | ログイン | 不要 |
| POST | `/api/auth/logout` | ログアウト | 不要 |
| GET | `/api/auth/callback` | OAuth コールバック（code → session 交換） | 不要 |

### 設定（`/api/settings`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/settings/profile` | プロフィール取得（`weeklyPomodoroGoal` を含む） | 必要 |
| PATCH | `/api/settings/profile` | プロフィール更新（`name`） | 必要 |
| PATCH | `/api/settings/password` | パスワード変更 | 必要 |
| DELETE | `/api/settings/account` | アカウント削除 | 必要 |
| PATCH | `/api/settings/weekly-goal` | 週間ポモドーロ目標更新。body: `{ weeklyPomodoroGoal: 1..50, applyFrom?: "this_week" \| "next_week" }`（既定 `next_week`） | 必要 |

`applyFrom` の挙動:
- `next_week`（既定）: `User.weeklyPomodoroGoal` のみ更新。今週の `WeeklyReview.goalSnapshot` は変更しない（過去の達成率を保護）
- `this_week`: `User.weeklyPomodoroGoal` 更新 + 今週の `WeeklyReview.goalSnapshot` を upsert（トランザクション）

#### 計画中の拡張（Issue #434）

`GET /api/settings/profile` のレスポンスに以下を含める:

- `weeklyPomodoroGoal: number | null` — 現在の週間目標
- `onboardingCompletedAt: string | null` — オンボーディング完了日時（ISO）

`PATCH /api/settings/profile` のリクエストに以下を追加:

- `weeklyPomodoroGoal?: number` — 1..50
- `applyFrom?: "this_week" | "next_week"` — 目標変更の適用タイミング
  - `next_week`（デフォルト）: `User.weeklyPomodoroGoal` のみ更新。今週の `WeeklyReview.goalSnapshot` は変更しない
  - `this_week`: `User.weeklyPomodoroGoal` + 今週の `WeeklyReview.goalSnapshot` を上書き

### ゴール（`/api/goals`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/goals` | ゴール一覧（`?status=` でフィルタ可） | 必要 |
| POST | `/api/goals` | ゴール作成 | 必要 |
| PATCH | `/api/goals/[id]` | ゴール更新 | 必要 |
| DELETE | `/api/goals/[id]` | ゴール削除 | 必要 |
| GET | `/api/goals/tree` | ゴール → タスクのツリー取得（active のみ） | 必要 |

### タスク（`/api/tasks`）

フラットルート。`goalId` はオプショナル（ゴール未紐付けタスクも作成可能）。認可は `userId` で確認する。

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/tasks?goalId=xxx` | タスク一覧（goalId 省略時は全タスク） | 必要 |
| POST | `/api/tasks` | タスク作成（body に `goalId`（任意）） | 必要 |
| GET | `/api/tasks/[id]` | タスク詳細 | 必要 |
| PATCH | `/api/tasks/[id]` | タスク更新（ステータス・scheduledDate・addedToTodayAt 変更含む） | 必要 |
| DELETE | `/api/tasks/[id]` | タスク削除 | 必要 |

### カンバン用タスク取得（`/api/tasks/kanban`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/tasks/kanban?weekStart=&weekEnd=&today=` | カンバン用タスク取得（今週＋今日＋完了） | 必要 |

クエリパラメータ:
- `weekStart`: 週の開始日（ISO 日付文字列、例: `2026-04-20`）
- `weekEnd`: 週の終了日（ISO 日付文字列、例: `2026-04-26`）
- `today`: 今日の日付（ISO 日付文字列、例: `2026-04-24`）

レスポンスにはタスクに紐付くゴール情報（`id`, `name`, `color`）が含まれる。

### タイムエントリ（`/api/time-entries`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/time-entries` | タイムエントリ一覧（フィルタ対応） | 必要 |
| POST | `/api/time-entries` | タイムエントリ作成 | 必要 |
| PATCH | `/api/time-entries/:id` | タイムエントリ更新（集中度） | 必要 |

GET クエリパラメータ（すべて任意）:
- `taskId`: タスクIDで絞り込み
- `date`: 日付（`YYYY-MM-DD`）で `startedAt` を絞り込み（単日）
- `startDate` / `endDate`: 日付範囲（`YYYY-MM-DD`）で `startedAt` を絞り込み（`date` と排他）
- `completed`: `true` / `false` で完了フラグ絞り込み
- `sessionType`: `pomodoro` / `manual` でセッション種別絞り込み

### 週次レビュー（`/api/weekly-reviews`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/weekly-reviews` | レビュー一覧（今週分がなければ自動生成） | 必要 |
| PATCH | `/api/weekly-reviews` | レビュー更新（upsert）。`nextActions`（JSON配列）と `memo` を受付 | 必要 |
| GET | `/api/weekly-reviews/[id]` | レビュー詳細（サマリー + タスクランキング） | 必要 |
| GET | `/api/weekly-reviews/[id]/stats` | 週次統計（曜日別・ゴール別・集中度分布） | 必要 |
| GET | `/api/weekly-reviews/readiness` | 振り返り準備状況（バナー表示用） | 必要 |

`GET /api/weekly-reviews` のレスポンス `review` には `goalSnapshot: number | null` を含む。これはその週の目標スナップショットで、週の最初のポモドーロ完了時に `User.weeklyPomodoroGoal` から記録される（`src/lib/weekly-review-snapshot.ts`）。Settings で「今週から適用」した場合のみ既存値が上書きされる。

PATCH リクエストボディ:
- `weekStartDate`（必須）: 週の開始日（`YYYY-MM-DD`）
- `nextActions`（任意）: アクション配列（JSON）。`nextAction` カラムに JSON 文字列として保存
- `memo`（任意）: 自由記述メモ
- `achievement` / `improvement` / `nextAction`（任意）: 旧形式（後方互換）

一覧取得時、今週の月曜日を基準に当週分のレビューレコードが存在しなければ自動生成する。
各レビューには TimeEntry（sessionType=pomodoro, completed=true）から集計した `pomodoroCount`、`totalMinutes`、`prevPomodoroCount`、`prevTotalMinutes` を付与。

GET レスポンスには `prevActions`（過去4週分の nextAction JSON）が含まれる。提案生成と達成判定に使用。既存のプレーンテキストデータは安全にスキップされる。

詳細取得（`/[id]`）の `taskRanking` にはタスクの `estimatedPomodoros` も含まれ、見積もり vs 実績の比較に使用される。

準備状況（`/readiness`）レスポンス:
- `weekStartDate`: 今週月曜日（ISO 文字列）
- `pomodoroCount`: 今週の完了ポモドーロ数
- `activeDays`: 今週のアクティブ日数（ポモドーロを実施した日数）
- `reviewId`: 今週のレビュー ID
- `isReviewCompleted`: 振り返り（reflection）入力済みか
- `remainingPomodoros`: 条件達成まで残りのポモドーロ数（max(0, 4 - count)）
- `remainingActiveDays`: 条件達成まで残りのアクティブ日数（max(0, 2 - days)）

### インサイト（`/api/insights`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/insights?period=1m\|3m\|all` | インサイト集計データ取得 | 必要 |
| GET | `/api/insights/streak` | ストリーク（連続ポモドーロ実施日数）取得 | 必要 |

クエリパラメータ:
- `period`: 集計期間（`1m`=1ヶ月、`3m`=3ヶ月、`all`=全期間。デフォルト: `1m`）

レスポンスに含まれるデータ:
- `trends`: 週次ポモドーロ数・作業時間・高集中率の推移
- `goalDistribution`: ゴール別のポモドーロ数・作業時間・割合
- `energyMap`: 曜日×時間帯ごとのポモドーロ回数（ヒートマップ用）
- `focusAnalysis`: 時間帯別・曜日別の高集中率
- `cards`: 自動生成されたインサイトカード（ゴールデンタイム、成長、弱点曜日など）
- `totalPomodoros`, `totalMinutes`: 期間内の合計値

### Push 通知（`/api/push-subscriptions`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/push-subscriptions` | FCM トークンを登録（upsert） | 必要 |
| DELETE | `/api/push-subscriptions` | FCM トークンを削除 | 必要 |

### ポモドーロスケジュール（`/api/pomodoro-schedules`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/pomodoro-schedules` | 通知スケジュールを作成（既存の未通知分は自動削除）。`sessionStart`（セッション開始時刻）と `fcmTokenId`（送信先デバイス）を指定 | 必要 |
| DELETE | `/api/pomodoro-schedules` | 未通知のスケジュールを全削除 | 必要 |

### 計画中の API（オンボーディング / 週間目標 / 分析強化）

> Issue #434 / #435、および Pomovue 分析機能の Phase 1-3 で順次追加予定。

#### オンボーディング（`/api/onboarding`） — Issue #435

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/onboarding/complete` | 初回セットアップ完了。トランザクションで 週間目標保存 + 初期ゴール作成（任意）+ `User.onboardingCompletedAt` / `onboardingMeta` 更新 | 必要 |

リクエストボディ:

```ts
{
  weeklyHours: "under5" | "5-10" | "10-20" | "over20",  // Step 1 の回答
  weeklyPomodoroGoal: number,                            // 1..50（Step 2 で確定した値）
  goal?: { name: string, color: string }                 // Step 3（スキップ時は省略）
}
```

レスポンス:

```ts
{ completedAt: string }  // ISO datetime
```

処理フロー（トランザクション内）:
1. `User.weeklyPomodoroGoal = input.weeklyPomodoroGoal` を更新
2. `input.goal` があれば `Goal` を作成
3. `User.onboardingCompletedAt = now()`、`User.onboardingMeta.setupAnswers = { weeklyHours, recommendedPomodoros, customPomodoros }` を更新

#### 週次レビュー拡張（`/api/weekly-reviews`） — Issue #434 / Phase 2

| メソッド | パス | 変更内容 |
|---------|------|---------|
| GET | `/api/weekly-reviews` | レスポンスの各レビューに `goalSnapshot: number \| null` を追加（#434） |
| GET | `/api/weekly-reviews/[id]/stats` | レスポンスに `insights[]` / `memoHints[]` を追加（L1/L2、Phase 1） |
| PATCH | `/api/weekly-reviews` | リクエストに `actionResult?: "done" \| "partial" \| "not_done"` を追加（Phase 2） |

#### 週次チャレンジ（`/api/weekly-reviews/challenge`） — Phase 2

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/weekly-reviews/challenge` | 今週のチャレンジを取得（無ければサーバーが自動生成） |
| PATCH | `/api/weekly-reviews/challenge` | `status` を `accepted` / `skipped` / `completed` に更新 |

#### インサイト拡張（`/api/insights`） — Phase 2-3

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/insights/streaks` | 3 種ストリーク（連続日数 / レビュー連続週数 / アクション実行率）取得（Phase 2） |
| GET | `/api/insights/correlations` | 相関分析（ポモドーロ vs 集中度、休憩 vs 集中度 など）（Phase 3 / Pro） |
| GET | `/api/insights/monthly-digest` | 月次ダイジェスト（Phase 3 / Pro） |
| GET | `/api/insights/growth-report` | 成長レポート（3 ヶ月 / 6 ヶ月 / 年間）（Phase 3 / Pro） |
| GET | `/api/weekly-reviews/timeline` | 振り返りタイムライン（過去レビューの時系列閲覧）（Phase 3 / Pro） |

### 設計方針（計画中 API）

- インサイト・ダイジェスト・成長レポートは **DB に保存せず、リクエスト時にサーバーサイドで都度計算する**
- 既存の `byDayOfWeek` / `byGoal` / `byFocusLevel` / `interruptionStats` のデータをそのまま再利用。新しいデータ収集は不要
- `POST /api/onboarding/complete` は冪等にしない（オンボーディング完了は 1 回のみのため、`onboardingCompletedAt != null` のときは 409 Conflict を返す）

> 他のリソース API は実装に合わせて随時追加する。

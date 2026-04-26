# API Routes 設計

**更新日**: 2026-04-25

---

## 概要

Next.js App Router の Route Handlers（`app/api/v1/`）でバックエンド API を構築する。

---

## ディレクトリ構成

シンプルな CRUD は route.ts に直接記述する。認証ロジックなどの共有処理は `src/lib/` に配置する。

```
src/app/api/v1/
├── auth/
│   ├── signup/
│   │   └── route.ts           # POST /api/v1/auth/signup
│   ├── login/
│   │   └── route.ts           # POST /api/v1/auth/login
│   └── logout/
│       └── route.ts           # POST /api/v1/auth/logout
├── goals/
│   ├── route.ts               # GET / POST
│   └── [id]/
│       └── route.ts           # GET / PATCH / DELETE
├── milestones/
│   ├── route.ts               # GET / POST
│   └── [id]/
│       └── route.ts           # GET / PATCH / DELETE
├── settings/
│   ├── profile/
│   │   └── route.ts           # GET / PATCH
│   ├── password/
│   │   └── route.ts           # PATCH
│   └── account/
│       └── route.ts           # DELETE
├── dashboard/
│   └── tasks/
│       └── route.ts           # GET（かんばん用タスク取得）
├── tasks/
│   ├── route.ts               # GET / POST
│   └── [id]/
│       └── route.ts           # GET / PATCH / DELETE
├── insights/
│   └── route.ts               # GET（インサイト集計）
├── time-entries/
│   └── route.ts              # GET / POST
└── weekly-reviews/
    ├── route.ts               # GET（一覧 + 自動生成）
    └── [id]/
        ├── route.ts           # GET / PATCH
        └── stats/
            └── route.ts       # GET（曜日別・ゴール別統計）
```

---

## 設計方針

1. **RESTful** — リソース単位で URL を設計する
2. **シンプル構成** — Route Handler 内で認証・バリデーション・DB 操作を完結。複雑なロジックは `_logic/` に抽出
3. **認証** — API Route はミドルウェアでリダイレクトせず、各 Route 内で認証チェック
4. **バリデーション** — `src/schemas/` の Zod スキーマで入力検証
5. **エラーレスポンス** — `src/lib/api-response.ts` で統一フォーマット
6. **パス定数** — `src/constants/api-routes.ts` で API パスを一元管理

### リクエストの流れ

```
ブラウザ
  → Route Handler（認証チェック + Zod バリデーション + Prisma DB 操作）
  → 複雑な場合: _logic/ にロジックを抽出
```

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

### 認証（`/api/v1/auth`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/v1/auth/signup` | 新規登録 | 不要 |
| POST | `/api/v1/auth/login` | ログイン | 不要 |
| POST | `/api/v1/auth/logout` | ログアウト | 不要 |

### 設定（`/api/v1/settings`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/settings/profile` | プロフィール取得 | 必要 |
| PATCH | `/api/v1/settings/profile` | プロフィール更新 | 必要 |
| PATCH | `/api/v1/settings/password` | パスワード変更 | 必要 |
| DELETE | `/api/v1/settings/account` | アカウント削除 | 必要 |

### ゴール（`/api/v1/goals`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/goals` | ゴール一覧（`?status=` でフィルタ可） | 必要 |
| POST | `/api/v1/goals` | ゴール作成 | 必要 |
| PATCH | `/api/v1/goals/[id]` | ゴール更新 | 必要 |
| DELETE | `/api/v1/goals/[id]` | ゴール削除 | 必要 |

### マイルストーン（`/api/v1/milestones`）

フラットルート。一覧・作成時は `goalId` をクエリ / body で指定。認可は親ゴールの `userId` で確認する。

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/milestones?goalId=xxx` | マイルストーン一覧 | 必要 |
| POST | `/api/v1/milestones` | マイルストーン作成（body に `goalId`） | 必要 |
| GET | `/api/v1/milestones/[id]` | マイルストーン詳細 | 必要 |
| PATCH | `/api/v1/milestones/[id]` | マイルストーン更新（ステータス変更含む） | 必要 |
| DELETE | `/api/v1/milestones/[id]` | マイルストーン削除 | 必要 |

### タスク（`/api/v1/tasks`）

フラットルート。`goalId` はオプショナル（ゴール未紐付けタスクも作成可能）。認可は `userId` で確認する。

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/tasks?goalId=xxx` | タスク一覧（goalId 省略時は全タスク） | 必要 |
| POST | `/api/v1/tasks` | タスク作成（body に `goalId`（任意）） | 必要 |
| GET | `/api/v1/tasks/[id]` | タスク詳細 | 必要 |
| PATCH | `/api/v1/tasks/[id]` | タスク更新（ステータス・scheduledDate・addedToTodayAt 変更含む） | 必要 |
| DELETE | `/api/v1/tasks/[id]` | タスク削除 | 必要 |

### ダッシュボード（`/api/v1/dashboard`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/dashboard/tasks?weekStart=&weekEnd=&today=` | かんばん用タスク取得（今週＋今日＋完了） | 必要 |

クエリパラメータ:
- `weekStart`: 週の開始日（ISO 日付文字列、例: `2026-04-20`）
- `weekEnd`: 週の終了日（ISO 日付文字列、例: `2026-04-26`）
- `today`: 今日の日付（ISO 日付文字列、例: `2026-04-24`）

レスポンスにはタスクに紐付くゴール情報（`id`, `name`, `color`）が含まれる。

### タイムエントリ（`/api/v1/time-entries`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/time-entries` | タイムエントリ一覧（フィルタ対応） | 必要 |
| POST | `/api/v1/time-entries` | タイムエントリ作成 | 必要 |

GET クエリパラメータ（すべて任意）:
- `taskId`: タスクIDで絞り込み
- `date`: 日付（`YYYY-MM-DD`）で `startedAt` を絞り込み（単日）
- `startDate` / `endDate`: 日付範囲（`YYYY-MM-DD`）で `startedAt` を絞り込み（`date` と排他）
- `completed`: `true` / `false` で完了フラグ絞り込み
- `sessionType`: `pomodoro` / `manual` でセッション種別絞り込み

### 週次レビュー（`/api/v1/weekly-reviews`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/weekly-reviews` | レビュー一覧（今週分がなければ自動生成） | 必要 |
| GET | `/api/v1/weekly-reviews/[id]` | レビュー詳細（サマリー + タスクランキング） | 必要 |
| GET | `/api/v1/weekly-reviews/[id]/stats` | 週次統計（曜日別・ゴール別・集中度分布） | 必要 |

一覧取得時、今週の月曜日を基準に当週分のレビューレコードが存在しなければ自動生成する。
各レビューには TimeEntry（sessionType=pomodoro, completed=true）から集計した `pomodoroCount`、`totalMinutes`、`prevPomodoroCount`、`prevTotalMinutes` を付与。

詳細取得（`/[id]`）の `taskRanking` にはタスクの `estimatedPomodoros` も含まれ、見積もり vs 実績の比較に使用される。

### インサイト（`/api/v1/insights`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/insights?period=1m\|3m\|all` | インサイト集計データ取得 | 必要 |

クエリパラメータ:
- `period`: 集計期間（`1m`=1ヶ月、`3m`=3ヶ月、`all`=全期間。デフォルト: `1m`）

レスポンスに含まれるデータ:
- `trends`: 週次ポモドーロ数・作業時間・高集中率の推移
- `goalDistribution`: ゴール別のポモドーロ数・作業時間・割合
- `energyMap`: 曜日×時間帯ごとのポモドーロ回数（ヒートマップ用）
- `focusAnalysis`: 時間帯別・曜日別の高集中率
- `cards`: 自動生成されたインサイトカード（ゴールデンタイム、成長、弱点曜日など）
- `totalPomodoros`, `totalMinutes`: 期間内の合計値

> 他のリソース API は実装に合わせて随時追加する。

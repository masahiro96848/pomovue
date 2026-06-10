# API 設計（Hono + Spec-first OpenAPI）

**更新日**: 2026-05-31
**対象スタック**: Hono on Cloudflare Workers + Valibot + Better Auth + Drizzle + Spec-first OpenAPI

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの API 設計と運用を定義する。OpenAPI 仕様とクライアント生成のワークフローは [openapi-workflow.md](./openapi-workflow.md) に分離。

旧スタック（Next.js Route Handlers + Prisma + Supabase Auth）からの段階的移行は #482 関連 Issue で進行中。

---

## 1. 概要

**Hono** で API を構築し、**Cloudflare Workers** で実行する。API の Source of Truth は **手書きの `api-spec/openapi.yaml`**（Spec-first）。Web / Mobile クライアントは **openapi-generator** で自動生成する。

```
api-spec/openapi.yaml ← API の契約（手書き、Source of Truth）
       │
       │ openapi-generator
       ↓
   ┌───┴────────┐
[TS Client]   [Dart Client]   ... 他言語
   │             │
   ↓             ↓
[Web]         [Mobile (将来)]
(Vite +       (React Native /
React Router) Flutter)

       ↑
       │ 仕様と実装の整合チェック（CI）
       │
   [Hono Server]
   仕様に従って実装
```

詳細は [openapi-workflow.md](./openapi-workflow.md) を参照。

---

## 2. ディレクトリ構成

```
src/server/
├── index.ts                        # Hono アプリエントリ
├── middleware/
│   ├── auth.ts                     # Better Auth セッション検証
│   ├── db.ts                       # per-request Drizzle Client
│   ├── cache.ts                    # Cache-Control ヘッダ
│   ├── error.ts                    # エラーハンドリング + ログ
│   ├── rate-limit.ts               # レートリミット（Cloudflare KV or Durable Objects）
│   └── cors.ts                     # CORS（必要に応じて）
├── routes/                         # endpoint 別ハンドラ
│   ├── auth.ts                     #   /api/auth/*（Better Auth handler 委譲）
│   ├── me.ts                       #   /api/me
│   ├── insights.ts
│   ├── weekly-reviews.ts
│   ├── settings.ts
│   ├── onboarding.ts
│   ├── goals.ts
│   ├── tasks.ts
│   ├── time-entries.ts
│   └── pomodoro-schedules.ts
├── _logic/                         # 純粋ロジック関数
│   ├── insights/
│   ├── weekly-reviews/
│   └── ...
└── better-auth.ts                  # Better Auth インスタンス
```

詳細は [architecture.md](./architecture.md) を参照。

---

## 3. リクエストの流れ

```
クライアント (Web Vite / Mobile RN)
   │ HTTP
   ↓
[Cloudflare Workers]
   ↓
[Hono アプリ src/server/index.ts]
   ↓
ミドルウェア（順次適用）
   ├── error.ts          # try/catch とログ
   ├── cors.ts           # 必要に応じて
   ├── rate-limit.ts     # IP/userId ごとの制限
   ├── auth.ts           # Better Auth セッション → c.set("userId")
   ├── db.ts             # Drizzle Client → c.set("db")
   └── cache.ts          # Cache-Control ヘッダ
   ↓
[ルート src/server/routes/*.ts]
   ├── Valibot で入力検証
   ├── server/_logic/{domain}/* を呼ぶ
   └── c.json(response) でレスポンス整形
   ↓
[Drizzle → Turso]
```

---

## 4. ルートの書き方（標準パターン）

```ts
// src/server/routes/goals.ts
import { Hono } from "hono";
import { vValidator } from "@hono/valibot-validator";
import * as v from "valibot";

import { fetchGoalsByUser } from "@server/_logic/goals/queries";
import { createGoal } from "@server/_logic/goals/mutations";

const app = new Hono<AppEnv>();

// GET /api/goals
app.get("/", async (c) => {
  const goals = await fetchGoalsByUser(c.get("db"), c.get("userId"));
  return c.json({ data: goals });
});

// POST /api/goals
app.post(
  "/",
  vValidator("json", v.object({
    name: v.pipe(v.string(), v.minLength(1), v.maxLength(100)),
    color: v.optional(v.string()),
  })),
  async (c) => {
    const input = c.req.valid("json");
    const goal = await createGoal(c.get("db"), c.get("userId"), input);
    return c.json({ data: goal }, 201);
  },
);

export default app;
```

```ts
// src/server/index.ts
import { Hono } from "hono";

import goals from "./routes/goals";
import tasks from "./routes/tasks";
// ...

import { authMiddleware } from "./middleware/auth";
import { dbMiddleware } from "./middleware/db";
import { errorHandler } from "./middleware/error";

const app = new Hono<AppEnv>();

app.use("*", errorHandler);
app.use("/api/*", dbMiddleware);
app.use("/api/*", authMiddleware);

app.route("/api/auth", authRoutes);   // Better Auth handler
app.route("/api/goals", goals);
app.route("/api/tasks", tasks);
// ...

export default app;
```

### AppEnv 型

Hono の Context に乗せる型を定義：

```ts
// src/server/types.ts
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type * as schema from "@external/db/drizzle";

export type AppEnv = {
  Bindings: {
    TURSO_DATABASE_URL: string;
    TURSO_AUTH_TOKEN: string;
    BETTER_AUTH_SECRET: string;
    // ...
  };
  Variables: {
    db: LibSQLDatabase<typeof schema>;
    userId: string;
    sessionId: string;
  };
};
```

---

## 5. 設計方針

| # | 方針 |
|---|---|
| 1 | **Spec-first OpenAPI** — `api-spec/openapi.yaml` が API の契約。Hono 実装は仕様を満たすように書く |
| 2 | **薄いルート** — `routes/*.ts` は HTTP concern（認証・バリデーション・レスポンス整形）のみ。集計・トランザクション・複雑な DB 操作は `server/_logic/{domain}/` に抽出 |
| 3 | **`_logic` は純粋関数** — 第 1 引数で Drizzle Client、第 2 引数以降で必要なドメイン値（userId など）を受ける。テストで mock しやすい設計 |
| 4 | **認証** — Better Auth のセッションを Hono auth middleware で検証し `c.set("userId", ...)` |
| 5 | **バリデーション** — Valibot で入力検証（`@hono/valibot-validator`） |
| 6 | **エラーレスポンス** — `error.ts` ミドルウェアで統一フォーマットに変換 |
| 7 | **RESTful** — リソース単位で URL を設計、HTTP メソッドで操作を区別 |
| 8 | **クエリでの userId フィルタ徹底** — RLS がないため `_logic` 内のクエリで必ず `userId` フィルタを付ける（[drizzle-conventions.md](./drizzle-conventions.md) 参照） |

### `_logic` の配置

```
src/server/_logic/
├── goals/                          # CRUD ドメイン: 読み取り / 書き込みで分離
│   ├── types.ts                    #   ドメイン型（CreateGoalInput 等）
│   ├── queries/                    #   読み取り（fetch-*）
│   │   ├── index.ts                #     barrel 再エクスポート
│   │   ├── fetch-goals.ts
│   │   └── fetch-goal.ts
│   └── mutations/                  #   書き込み（create/update/delete-*）
│       ├── index.ts                #     barrel 再エクスポート
│       ├── create-goal.ts
│       ├── update-goal.ts
│       └── delete-goal.ts
├── tasks/                          # CRUD ドメイン（goals と同じ形）
│   ├── types.ts
│   ├── queries/
│   └── mutations/                  #   assert-goal-owned.ts 等の非公開ヘルパもここ
├── time-entries/                   # CRUD ドメイン（タスクに紐づく作業ログ）
│   ├── types.ts
│   ├── queries/                    #   fetch-time-entries.ts（フィルタ付き一覧）
│   └── mutations/                  #   create（冪等）/ update + assert-task-owned.ts
├── insights/                       # 集計ドメイン: エンドポイント単位でディレクトリ分割
│   ├── index.ts                    #   barrel 再エクスポート（overview/ + streak/ + weekly-goal/）
│   ├── overview/                   #   GET /api/insights（全期間 / 今週 / 今月 / 月別 + ベストデイ）
│   │   ├── fetch-completed-totals.ts
│   │   ├── fetch-day-counts.ts
│   │   ├── fetch-this-week-stats.ts
│   │   ├── fetch-this-month-count.ts
│   │   ├── fetch-monthly-summary.ts
│   │   └── compute-best-day.ts     #   日別カウントからベストデイ算出（純粋関数）
│   ├── streak/                     #   GET /api/insights/streak（ストリーク + 週間進捗）
│   │   ├── fetch-active-days.ts
│   │   └── fetch-weekly-progress.ts
│   ├── weekly-goal/                #   GET /api/insights/weekly-goal（週間目標 + ゴール別完了内訳）
│   │   └── fetch-weekly-goal.ts
│   └── weekly-report/              #   GET /api/insights/weekly-report（週次推移レポート #554）
│       └── fetch-weekly-report.ts  #   週バケット × aggregateWeekStats 再利用 + 予定消化素材 + ゴール別累積
├── settings/                       # 設定ドメイン: プロフィール / 週間目標 / アカウント
│   ├── types.ts
│   ├── queries/                    #   fetch-profile.ts
│   └── mutations/                  #   update-profile / update-weekly-goal（batch）/ soft-delete-account
└── weekly-reviews/                # 集計ドメイン: 機能 / 操作ごとにファイル
    ├── index.ts                    #   barrel 再エクスポート
    ├── aggregate-week-stats.ts     #   曜日 / ゴール / 集中度 / 中断 / 時間帯 / 連続日数
    ├── aggregate-plan-summary.ts   #   計画 vs 実績（見積合計 / 計画消化 / 見積り精度 / ゴール別）#553
    ├── aggregate-week-summary.ts   #   件数 / 合計分 / 稼働日数 / 平均（純粋関数 computeWeekSummary 同梱）
    ├── build-navigation.ts         #   前後週の開始日を算出（純粋関数）
    ├── fetch-oldest-week-start.ts  #   最古エントリの属する週（データ有無判定）
    ├── fetch-review-notes.ts       #   保存済みメモ取得
    └── upsert-review.ts            #   メモ upsert
```

**ポイント**:
- HTTP 層（Hono）から分離されているため、テスト時に Hono Context なしで呼び出せる
- 第 1 引数で `db: LibSQLDatabase` を受ける（インポートではなく注入）
- 命名: `fetch-*` / `aggregate-*` / `upsert-*` / `compute-*` のように動詞接頭辞で意図を明示
- **CRUD ドメイン（goals / tasks）は `queries/`・`mutations/` ディレクトリに分け、操作ごとに 1 ファイル**。`index.ts`（barrel）で再エクスポートするため import は `@server/_logic/{domain}/queries` / `.../mutations`
- **集計が主役のドメイン（insights / weekly-reviews）は無理に query/mutation に寄せず、機能 / 操作ごとのファイルで凝集**させる
- 検索・カンバン等の重い読み取りが増えたら `queries/` 配下にファイルを足して育てる
- mutation 専用ヘルパ（例: goal 所有チェック `assert-goal-owned.ts`）は `mutations/` 内の非公開ファイルに置き、barrel からは再エクスポートしない

### レスポンス形式

```json
// 成功
{ "data": { ... } }

// エラー
{ "error": { "code": "not_found", "message": "..." } }

// バリデーションエラー
{ "error": { "code": "validation_error", "message": "...", "details": { "field": ["..."] } } }
```

OpenAPI 仕様にもこのフォーマットを `components.schemas` で定義し、全レスポンスから参照する。

---

## 6. セキュリティ

### 認証（Better Auth）

- Hono の auth middleware で Better Auth セッションを検証
- Web は Cookie、Mobile は Bearer Token（Better Auth は両対応）
- 未認証時は 401 を返す
- 詳細は [auth.md](./auth.md) / [better-auth-setup.md](./better-auth-setup.md)

### 認可（userId フィルタ）

全 CRUD で `_logic` 内の Drizzle クエリに `userId` フィルタを必ず付ける。SQLite に RLS がないため、これがアプリのセキュリティの最重要規約。

```ts
// ❌ 悪い例
const goal = await db.select().from(goals).where(eq(goals.id, goalId)).get();

// ✅ 良い例
const goal = await db.select().from(goals)
  .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
  .get();
```

### レートリミット

Cloudflare の **KV** / **Durable Objects** / **Rate Limiting binding** を使って Hono middleware で実装。

| 対象 | 制限 | キー |
|------|------|------|
| 認証エンドポイント (`/api/auth/*`) | 5回/分 | IP アドレス |
| 一般 API (`/api/*`) | 60回/分 | userId（未認証は IP） |

詳細実装は PoC 時に確定。

### セキュリティヘッダ

Hono の middleware（or `hono/secure-headers`）で全レスポンスに以下を付与:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security`

### CSRF 対策

- Web: Better Auth の Cookie が `SameSite=Lax`（または `None; Secure` クロスドメイン時）
- Mobile: Bearer Token のため CSRF 自体が成立しない

---

## 7. キャッシュ戦略

Hono の `cache` middleware（or 自前）で `Cache-Control` ヘッダを設定。

| 種別 | エンドポイント例 | Cache-Control |
|------|---|---|
| 集計データ（短期） | `/api/insights` | `private, max-age=60, stale-while-revalidate=300` |
| マスタデータ | `/api/goals` | `private, max-age=10, must-revalidate` |
| ミューテーション後 | POST/PATCH/DELETE のレスポンス | `no-store` |

詳細値は実装時に PoC 結果を踏まえて調整。

---

## 8. エンドポイント一覧

> **注意**: 具体的なエンドポイントは `api-spec/openapi.yaml` を Source of Truth とする。本セクションは概要。

### 認証（`/api/auth/*` — Better Auth 委譲）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/auth/sign-up` | 新規登録 | 不要 |
| POST | `/api/auth/sign-in` | ログイン | 不要 |
| POST | `/api/auth/sign-out` | ログアウト | 必要 |
| GET | `/api/auth/session` | セッション取得 | 必要 |
| GET | `/api/auth/callback/:provider` | OAuth コールバック | 不要 |
| GET | `/api/me` | 自分の情報取得（userId + 設定値） | 必要 |

実際の path 構造は Better Auth の規約に従う（[better-auth-setup.md](./better-auth-setup.md) 参照）。

### 設定（`/api/settings/*`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/settings/profile` | プロフィール取得（`weeklyPomodoroGoal` 含む） | 必要 |
| PATCH | `/api/settings/profile` | プロフィール更新（`name` 等） | 必要 |
| PATCH | `/api/settings/weekly-goal` | 週間ポモドーロ目標更新（`applyFrom: "this_week" / "next_week"`） | 必要 |
| DELETE | `/api/settings/account` | アカウント削除（論理削除） | 必要 |

> 上記は実装済み。`PATCH /api/settings/profile` は `name`（1〜50 文字）のみ更新する。`PATCH /api/settings/weekly-goal` は目標（1〜50）を更新し、`applyFrom=this_week`（既定）のときは `db.batch` でユーザー設定と今週の週次レビュー `goalSnapshot` を一括反映、`next_week` のときはユーザー設定のみ更新する。`DELETE /api/settings/account` は `deletedAt` をセットする論理削除で、以降のリクエストは auth middleware で弾かれる（クライアントはサインアウト処理を行う）。パスワード変更系は Google OAuth 専用のため提供しない。

### オンボーディング（`/api/onboarding`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/onboarding` | 初回セットアップ完了 | 必要 |

> 上記は実装済み。`onboardedAt`（完了時刻）+ `weeklyPomodoroGoal`（1〜50）+ `usagePurpose`（Step 1 の学習時間バケット `under5` / `5-10` / `10-20` / `over20`）を一括更新し、`goal`（`{ name, color? }`）指定があれば `db.batch` で同一トランザクションとして最初のゴールを作成する。レスポンスは `{ onboardedAt, weeklyPomodoroGoal, usagePurpose, goal }`（goal はスキップ時 null）。完了判定は Better Auth セッションの `onboardedAt` で行うため、状態取得用の GET は設けない。

### ゴール（`/api/goals/*`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/goals` | ゴール一覧（`?status=` でフィルタ） | 必要 |
| POST | `/api/goals` | ゴール作成 | 必要 |
| GET | `/api/goals/:id` | ゴール詳細 | 必要 |
| PATCH | `/api/goals/:id` | ゴール更新 | 必要 |
| DELETE | `/api/goals/:id` | ゴール削除 | 必要 |
| GET | `/api/goals/tree` | ゴール → タスクのツリー取得 | 必要 |

### タスク（`/api/tasks/*`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/tasks?goalId=xxx&status=xxx` | タスク一覧 | 必要 |
| GET | `/api/tasks/calendar?from=&to=` | Today カレンダー用タスク取得（範囲スコープ） | 必要 |
| POST | `/api/tasks` | タスク作成 | 必要 |
| GET | `/api/tasks/:id` | タスク詳細 | 必要 |
| PATCH | `/api/tasks/:id` | タスク更新 | 必要 |
| DELETE | `/api/tasks/:id` | タスク削除 | 必要 |
| GET | `/api/tasks/kanban` | カンバン用タスク取得（今週＋今日＋完了） | 必要 |

> 上記 CRUD（一覧/作成/詳細/更新/削除）は実装済み。一覧（`GET /api/tasks`）と詳細（`GET /api/tasks/:id`）は time_entries を集計した `TaskWithStats`（`Task` + `pomodoroCount` / `totalMinutes`）を返す。`pomodoroCount` は完了ポモドーロ（`sessionType = 'pomodoro'` かつ `completed = 1`）のみ、`totalMinutes` は全 time_entries の `durationMinutes` 合計（中断・手動計測を含む作業時間）。集計は `queries/task-stats.ts`（barrel 非公開）に集約し、作成/更新 mutation はベースの `Task` を返す。`/api/tasks/kanban` は後続ステップで実装予定。
>
> `GET /api/tasks/calendar`（`from`/`to` は必須・ISO `YYYY-MM-DD`）は Today カレンダー専用で、`scheduledDate` が `from..to`（包含）の予定タスク（全ステータス）と、未スケジュール（`scheduledStartTime IS NULL`）かつ `status=todo` のインボックスタスクのみを `TaskWithStats[]` で返す。統計は返却タスクの time_entries だけを集計するため、全タスク＋全履歴の読み取りを避けられる（`queries/fetch-tasks-for-calendar.ts`）。ルートは `/:id` より前に登録する。

### タイムエントリ（`/api/time-entries/*`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/time-entries` | タイムエントリ一覧（`taskId` / `sessionType` / `completed` / `from` / `to` でフィルタ） | 必要 |
| POST | `/api/time-entries` | タイムエントリ作成（冪等） | 必要 |
| PATCH | `/api/time-entries/:id` | 集中度（`focusLevel`）の更新 | 必要 |

> 上記は実装済み。POST は `(userId, taskId, startedAt)` の一意制約で**冪等**化しており、同一キーの再送は既存を返して `200`、新規作成は `201`（`onConflictDoNothing` + 既存フェッチ）。`startedAt < endedAt` を満たさない入力は `422`、他人のタスクを指定すると `404`。GET の期間フィルタ（`from` / `to`）は `startedAt` を基準にし、タイムゾーン変換はクライアント側で行う（`tzOffset` / カーソルページネーションは持たない）。完了ポモドーロの週次レビュー集計反映（旧スタックの `ensureWeeklyReviewSnapshot`）は weekly-reviews 実装後に対応する。

### 週次レビュー（`/api/weekly-reviews/*`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/weekly-reviews` | 対象週の集計（`?start=YYYY-MM-DD`、省略時は直前の完結週） | 必要 |
| PATCH | `/api/weekly-reviews` | メモ upsert（`weekStartDate`, `nextAction`, `memo`） | 必要 |

> 上記は実装済み。GET は単一週を返す設計で、レスポンスは `review`（サマリー + メモ）/ `prevWeekSummary`（前週・データ無ければ null）/ `stats`（曜日別・ゴール別・集中度・中断統計・時間帯別・最長連続日数）/ `navigation`（前後週の開始日）の 4 ブロック。TimeEntry が 1 件も無いユーザーは `review` / `stats` / `prevWeekSummary` が null。週窓は日曜（UTC）起点で、`byDayOfWeek` / `activeDays` は UTC 曜日、`byTimeOfDay` は JST 換算で集計する。PATCH は `(userId, weekStartDate)` をキーに `onConflictDoUpdate` で upsert し、`null` 指定で値をクリアする。集計は Postgres 専用 SQL（`EXTRACT(DOW)` / `AT TIME ZONE`）を廃し、対象週のエントリを Drizzle で取得して JS で整形する。

### インサイト（`/api/insights/*`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/insights` | 全期間 / 今週 / 今月 / 直近 6 ヶ月の集計 + ストリーク + ベストデイ | 必要 |
| GET | `/api/insights/streak` | 現在のストリーク + 今週の週間進捗（軽量版） | 必要 |
| GET | `/api/insights/weekly-goal` | 週間目標 + 今週の完了ポモドーロ合計 + ゴール別完了内訳（Today バナー用） | 必要 |
| GET | `/api/insights/weekly-report?from=&to=` | 週次推移レポート（#554）。週バケットごとの summary / stats / 予定消化素材 + ゴール別累積投資 | 必要 |

> 上記は実装済み。`GET /api/insights` はクエリパラメータを取らず、固定の総合サマリーを返す（`totalPomodoros` / `totalMinutes` / `currentStreak` / `longestStreak` / `thisWeek*` / `thisMonth` / `bestDay` / `avgPerDay` / `monthlySummary`）。ポモドーロ数は完了のみ、作業時間・活動日は完了 + 中断を含む（all-time `totalMinutes` は完了のみ）。日別バケットは SQLite がタイムゾーン集計できないため `startedAt` を取得して JST で JS 集計する。`GET /api/insights/streak` は週間目標が未設定なら `weeklyProgress` を `null` で返す。`GET /api/insights/weekly-goal` は Today 画面の週間目標バナー用で、`weeklyPomodoroGoal`（ユーザー単位の目標・未設定は `null`）/ `completedPomodoros`（今週・月曜始まり JST の完了合計）/ `byGoal`（ゴール別の完了数・件数降順・ゴール未設定は `goalName='未分類'`）を返す。完了は `sessionType='pomodoro'` かつ `completed=true`。`time_entries.task_id` は NOT NULL のため `byGoal` の合計は `completedPomodoros` と一致する。`GET /api/insights/weekly-report` は `from`/`to`（YYYY-MM-DD・必須）を週バケット（日曜始まり・weekly-reviews と同一規則）に分割し、各週の `summary`（WeekSummary）/ `stats`（WeekStats）/ `plannedPomodoros`（その週に scheduledDate を持つタスクの見積合計）/ `plannedDonePomodoros`（計画タスクを計画週内に実行した完了ポモ）と、`goals`（アクティブゴール別の見積合計・累積完了・直近 4 週ペース）を返す。範囲は最大 106 週（超過は 400）。週ごとに `aggregateWeekStats` を並列実行するため広範囲はクエリ数が増える（将来の最適化候補）。

### Push 通知（`/api/push-subscriptions`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/push-subscriptions` | FCM トークン登録（upsert） | 必要 |
| DELETE | `/api/push-subscriptions` | FCM トークン削除 | 必要 |

> 上記は実装済み。`POST` は `(userId, token)` をキーに upsert し（既存なら `userAgent` を更新）、常に 201 で `FcmToken` を返す。`DELETE` は本人の指定トークンを削除し（存在しなくても成功）、`{ deleted: true }` を返す。

### ポモドーロスケジュール（`/api/pomodoro-schedules`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/pomodoro-schedules` | 通知スケジュール作成 | 必要 |
| DELETE | `/api/pomodoro-schedules` | スケジュール削除 | 必要 |

> 上記は実装済み。`POST` は `taskId` の所有を検証（他人なら 404）し、本人の**未通知**スケジュールを全削除してから新規作成する（1 ユーザー 1 件・201 で `PomodoroSchedule` を返す）。`DELETE` は本人の**未通知**スケジュールを全削除し（通知済みは残す）、`{ deleted: true }` を返す。

---

## 9. 設計方針（補足）

- インサイト・ダイジェスト・成長レポート等の**分析データは DB に保存せず、リクエスト時にサーバーで都度計算**（既存方針を維持）
- 計画中の API（`/api/weekly-reviews/challenge` 等）は OpenAPI 仕様に追加してから実装
- 仕様の追加・変更は **api-spec/openapi.yaml を先に編集** してから Hono ルートを実装する Spec-first フロー

---

## 10. 旧スタックからの移行マッピング

| 旧 (Next.js Route Handler) | 新 (Hono) |
|---|---|
| `src/app/api/goals/route.ts` | `src/server/routes/goals.ts` |
| `requireAuth()` (`src/lib/api-auth.ts`) | `authMiddleware` (`src/server/middleware/auth.ts`) |
| Zod スキーマ (`src/external/dto/`) | Valibot + `api-spec/openapi.yaml` |
| `successResponse() / errorResponse()` | `c.json({ data })` / `c.json({ error }, status)` |
| `prisma` (`src/external/client/db/prisma.ts`) | `c.get("db")` 経由の Drizzle |
| `proxy.ts` のレートリミット | Hono の rate-limit middleware |
| `src/constants/api-routes.ts` | openapi-fetch が型推論で代替 |

---

## 関連ドキュメント

- [openapi-workflow.md](./openapi-workflow.md) — Spec-first OpenAPI フローの詳細
- [architecture.md](./architecture.md) — ディレクトリ設計全体像
- [database.md](./database.md) / [drizzle-conventions.md](./drizzle-conventions.md) — DB・Drizzle 規約
- [auth.md](./auth.md) / [better-auth-setup.md](./better-auth-setup.md) — 認証
- [testing.md](./testing.md) — Hono Test + _logic のテスト戦略

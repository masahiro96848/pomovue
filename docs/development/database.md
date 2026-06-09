# データベース設計

**更新日**: 2026-06-01
**対象スタック**: Turso (libSQL) + Drizzle ORM + Drizzle Kit

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの DB 設計と運用を定義する。スキーマ定義の詳細・命名規約・migration 運用の規約は [drizzle-conventions.md](./drizzle-conventions.md) に分離。

旧スタック（Supabase PostgreSQL + Prisma 7）からの段階的移行は #482 関連 Issue で進行中。

### 実装状況（Phase 3c）

旧 `prisma/schema.prisma` の全モデルを `src/external/db/drizzle.ts` に Drizzle スキーマとして移植済み（migration `drizzle/0002_domain_schema.sql`）。テーブル構成は以下。

| テーブル | Drizzle 変数 | 用途 | 備考 |
|---|---|---|---|
| `user` | （`src/external/auth/schema.ts`） | ユーザー | **Better Auth コアスキーマ（単数形）を app 拡張カラムで一元化**。別途 `users` テーブルは作らない |
| `goals` | `goals` | 目標管理の最上位単位 | `status` enum / `start_date`・`end_date` は date-only(text) |
| `tasks` | `tasks` | 実行可能な作業単位 | `goal_id` 任意・`scheduled_*` / `today` 系 index |
| `time_entries` | `timeEntries` | ポモドーロ / 手動の作業ログ | `uq_time_entry_session` で二重記録防止 |
| `fcm_tokens` | `fcmTokens` | デバイス別 FCM 送信先 | `uq_fcm_tokens_user_token` |
| `pomodoro_schedules` | `pomodoroSchedules` | Push 通知スケジュール | **`createdAt` のみ**（`updatedAt` なし）・`fcm_token_id` は `set null` |
| `weekly_reviews` | `weeklyReviews` | 週次振り返り | `uq_weekly_reviews_user_week` |

- **`user` テーブルの app 拡張カラム**（`timezone` / `weeklyPomodoroGoal` / `usagePurpose` / `onboardedAt` / `deletedAt`）は Better Auth の `additionalFields`（`input:false`）で session に載せる。旧 `users` テーブルからの移管。詳細は [auth.md](./auth.md)
- 全ドメインテーブルは `id` を `uuidv7()`（アプリ側生成）、`user_id` FK を `onDelete: "cascade"`、`createdAt`/`updatedAt` を `timestamps` ヘルパーで持つ
- PoC 検証用の `poc_pings` テーブルは migration `0003_drop_poc_pings` で削除済み

---

## 1. 技術スタック

| 項目 | 内容 |
|------|------|
| DB | **Turso (libSQL)**（SQLite ベース、Embedded Replica で世界中分散） |
| ORM | **Drizzle ORM** |
| Migration | **Drizzle Kit** |
| Schema 定義 | TypeScript（`src/external/db/drizzle.ts`） |

### 採用理由

- **Cloudflare Workers Free 枠で運用可能**（Prisma は workerd ランタイムでバンドルサイズ肥大、Drizzle は軽量）
- **Embedded Replica** により世界中のエッジで低レイテンシ
- **TypeScript-first ORM** で型推論が強力
- **SQL に近い書き方** で抽象化が浅く理解しやすい

---

## 2. ディレクトリ構成

```
project root/
├── drizzle/                                # migration SQL の出力先
│   ├── 0000_initial.sql
│   ├── 0001_add_xxx.sql
│   └── meta/                               # Drizzle Kit メタファイル
│
├── src/external/db/
│   └── drizzle.ts                          # スキーマ定義（テーブル + リレーション + 型）
│
├── drizzle.config.ts                       # Drizzle Kit 設定
└── package.json                            # npm scripts（migrate / generate / studio）
```

---

## 3. 接続構成

| 環境変数 | 用途 |
|---------|------|
| `TURSO_DATABASE_URL` | Turso DB の URL（`libsql://...`） |
| `TURSO_AUTH_TOKEN` | Turso 認証トークン |
| `TURSO_SYNC_URL` | Embedded Replica 同期先（任意、ローカル開発用） |

### per-request クライアント

Cloudflare Workers では **request ごとに Drizzle client を生成**する（connection 再利用が禁止）。

```ts
// src/server/middleware/db.ts
import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "@external/db/drizzle";

export const dbMiddleware = async (c, next) => {
  const client = createClient({
    url: c.env.TURSO_DATABASE_URL,
    authToken: c.env.TURSO_AUTH_TOKEN,
  });
  const db = drizzle(client, { schema });
  c.set("db", db);
  await next();
};
```

詳細は [api-routes.md](./api-routes.md) を参照。

### 環境別の接続先と Secrets 管理

環境ごとに **別々の Turso DB** を用意し、接続先を環境変数で切り替える。

| 環境 | DB | 接続情報の管理 |
|------|----|----------------|
| ローカル | dev 用 Turso DB（or ローカル replica） | `.env.local` の `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` |
| preview | preview 用 Turso DB | Cloudflare Workers Secrets（`wrangler secret put ... --env preview`） |
| 本番 | 本番用 Turso DB | Cloudflare Workers Secrets（`wrangler secret put ... --env production`） |

- Turso は 1 アカウントで複数 DB を作成できる（`turso db create growvie-preview`）。本番スキーマから派生する場合は `turso db create preview --from-db <prod-db>`
- Cloudflare 側は `wrangler.toml` の `[env.preview]` / `[env.production]` で環境を分け、トークン類は `wrangler secret put` で環境別に登録する
- **`TURSO_AUTH_TOKEN` 等のシークレットは `.env` をリポジトリにコミットしない**（`.env.example` でキー名のみ共有）

### DB の閲覧

Turso（libSQL/SQLite）の中身を確認する手段。いずれも Docker 不要。

| 手段 | コマンド / 場所 | 用途 |
|------|----------------|------|
| **Drizzle Studio** | `npm run db:studio`（= `drizzle-kit studio`） | ブラウザ GUI でテーブル閲覧・編集。スキーマ・型が効く普段使い用 |
| **Turso CLI** | `turso db shell <db-name>` | SQL シェルで直接クエリ。`turso db list` / `turso db show` で状態確認 |
| **Turso Dashboard** | app.turso.tech | DB 一覧・使用量・リージョン・メトリクスの監視 |

- 普段のデータ確認は **Drizzle Studio** が最も手軽
- `db:studio` の接続先は環境変数で切り替わるため、`.env.local` のトークンを差し替えれば preview / 本番も閲覧できる
- ただし **本番 DB を Studio で直接編集するのは事故の元**。本番は閲覧のみとし、変更は必ずマイグレーション（4. マイグレーション運用 参照）経由で行う

---

## 4. マイグレーション運用

### 環境別コマンド

| コマンド | 用途 | 状態 |
|---------|------|------|
| `npm run db:generate` | スキーマ変更から migration SQL を生成（`drizzle-kit generate`） | 実装済み |
| `npm run db:migrate` | DB にマイグレーション適用（`drizzle.config.ts` の接続先＝ローカルは `http://127.0.0.1:8080`） | 実装済み |
| `npm run db:push` | スキーマ → DB に直接反映（migration を介さない。**ローカル/プロトタイプ用、本番では使わない**） | 実装済み |
| `npm run db:check` | migration 履歴の整合性チェック（衝突・破損検出） | 実装済み |
| `npm run db:drop` | **未適用の** migration ファイルを履歴から削除（対話式。DB は変更しない） | 実装済み |
| `npm run db:reset` | **ローカル DB を初期化**（全テーブル削除 → `db:migrate` 再適用）。接続先がローカルでなければ中止 | 実装済み |
| `npm run db:studio` | Drizzle Studio で GUI 確認 | 実装済み |
| `npm run db:migrate:dev` | preview 環境への適用（dev DB） | 予定 |
| `npm run db:migrate:prod` | **本番への適用**（`DB_TARGET=production` + `dotenv -e .env.production` で本番 Turso 認証情報を読み込み `drizzle-kit migrate`） | 実装済み |
| `npm run db:seed` | シードデータ投入 | 予定 |

> **現状**: `db:migrate:prod` は `dotenv-cli` で `.env.production` の `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` を読み込み本番 DB に適用する。**前提条件として `.env.production`（gitignore 対象）にこの 2 キーを設定しておくこと**（本番接続先・トークンの実体）。`db:migrate:dev`（preview）は環境別デプロイ整備（Phase 3g）で追加予定。`db:seed` は Better Auth でのユーザー作成設計が必要なため Phase 3d 以降に移植する（詳細は §10）。
>
> **安全ガード（無言フォールバック禁止）**: `db:migrate:prod` は `DB_TARGET=production` を付けて起動する。`drizzle.config.ts` はこのとき `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` が未設定、または接続先がローカル（`127.0.0.1` / `localhost`）の場合は**即エラーで停止**する。これにより「本番のつもりでローカル dev DB（`http://127.0.0.1:8080`）に適用してしまう」事故を防ぐ。
> 本番デプロイ時は **migration 適用 → `npm run build` → `npm run deploy`** の順で行う（migration はコード反映前後どちらでも安全な追加変更を基本とする）。

### マイグレーションルール

1. スキーマ変更は必ず `src/external/db/drizzle.ts` を編集してから `npm run db:generate -- --name xxx` で SQL を生成する
2. 生成された SQL は `drizzle/` ディレクトリにコミットする
3. SQL を手で書き足したい場合は `--custom` フラグで空 SQL を生成し、手動で追記する
4. preview / 本番適用は `npm run db:migrate:dev` / `npm run db:migrate:prod` を使う
5. **本番では `db:push` を絶対に使わない**（スキーマと migration history がずれる）

### Drizzle migration の流れ

```
1. src/external/db/drizzle.ts を編集
2. npm run db:generate -- --name add_user_settings
   → drizzle/0001_add_user_settings.sql が出力される
3. SQL の中身を確認（破壊的変更がないかレビュー）
4. npm run db:migrate（ローカル DB に適用）
5. テストを書く / 動作確認
6. PR を出して merge → preview / 本番デプロイ時に db:migrate:dev / db:migrate:prod
```

### ロールバック（巻き戻し）

**Drizzle Kit は down migration を生成しない**（前進方向のみ）。`drizzle-kit rollback` のようなコマンドは存在しない。状況別に以下で対応する。

| 状況 | 対応 |
|---|---|
| migration を生成したが**まだどこにも適用していない** | `npm run db:drop` で対話的に該当 migration ファイルを履歴から削除 → スキーマを直して再 `db:generate`。DB は変更しない |
| ローカルに適用済みだが共有/本番には未反映 | スキーマ（`drizzle.ts`）を元に戻すか修正 → `npm run db:reset`（全削除 → 再適用）でローカルを作り直す |
| **共有/本番に適用済み**を取り消したい | 逆操作を行う**新しい前進 migration** を書く（例: 追加したカラムを `DROP COLUMN` する migration を `db:generate -- --custom` で作成）。**過去の migration ファイルを編集・削除してはいけない**（履歴がずれる） |

> 原則: 一度共有された migration は **イミュータブル**。「巻き戻し」も常に新しい前進 migration として表現する。`db:drop` は未共有 migration の整理専用。

### リセット（ローカル初期化）

ローカル DB をまっさらにして migration を全適用し直す。スキーマを大きく作り変えた直後や、適用が中途半端になった時に使う。

```bash
npm run db:reset
# = 全テーブル DROP → npm run db:migrate（履歴ごと再構築）
```

- `scripts/db-reset.mjs` が実体。接続先（`TURSO_DATABASE_URL`）が **ローカル（`http://127.0.0.1` / `localhost` / `file:` / `:memory:`）でなければ中止**し、本番初期化事故を防ぐ
- `__drizzle_migrations` テーブルごと削除するため、`db:migrate` が 0000 から全て再適用する
- 整合性だけ確認したい場合は破壊を伴わない `npm run db:check` を使う

---

## 5. RLS（Row Level Security）の代替

旧スタック（PostgreSQL + Supabase）では RLS を多層防御として使用していたが、**Turso (SQLite ベース) には RLS の概念がない**。

### 代わりの設計

| 防御層 | 実装方法 |
|---|---|
| **API 層での認証** | Hono の `auth` middleware（Better Auth）で `userId` を `c.set("userId", ...)` |
| **クエリ層での userId フィルタ** | server/_logic 内で必ず `where(eq(table.userId, ctx.userId))` を付ける |
| **型レベルでの強制（将来）** | _logic 関数の引数で `userId` を必須にし、引数なしクエリを禁止する型設計を検討 |

旧スタックの「Prisma + RLS による多層防御」の RLS 部分を、**Drizzle のクエリ層 + コードレビューでの徹底** に置き換える。

---

## 6. 論理削除（ソフトデリート）

旧スタックと同じ思想を維持：

| 状態 | `deletedAt` |
|------|-------------|
| アクティブ | `null` |
| 論理削除済み | 削除日時 |

### 退会フロー（新スタック）

1. `db.update(user).set({ deletedAt: new Date() }).where(eq(user.id, userId))` で論理削除（`user` は Better Auth コアテーブル＝単数形）
2. Better Auth セッション破棄
3. Better Auth 経由で auth 系テーブルから物理削除（Drizzle adapter 経由）
4. 関連データ（goals, tasks 等）は `user` に紐づいたまま保持

### 再登録ブロック

退会済みユーザーの再登録は API 層で `deletedAt != null` を検出してブロックする。

### 将来対応

- 猶予期間経過後の物理削除ジョブ（Cloudflare Cron Trigger）
- GDPR 対応の即時物理削除

---

## 7. 命名規約

| 対象 | 規約 | 例 |
|------|------|-----|
| テーブル名 | snake_case（複数形） | `time_entries` |
| カラム名 | snake_case | `user_id`, `created_at` |
| Drizzle テーブル変数 | camelCase（複数形） | `timeEntries`, `users` |
| Drizzle カラム参照 | camelCase | `users.userId`, `users.createdAt` |

Drizzle スキーマ定義時に `.notNull().default(sql\`(strftime('%s', 'now') * 1000)\`)` 等で DB 側のデフォルト値を指定。命名は table/column の引数で `"snake_case"`、TS 変数は `camelCase` で管理。

詳細は [drizzle-conventions.md](./drizzle-conventions.md) を参照。

---

## 8. SQLite と PostgreSQL の主要差分（移行時の注意）

| 機能 | PostgreSQL（旧） | Turso/libSQL（新） |
|---|---|---|
| UUID 自動生成 | `gen_random_uuid()` | アプリ側で `uuidv7()` 等を生成して INSERT |
| Enum 型 | `enum` 型 | `text` + CHECK 制約 or アプリ側の Union 型 |
| 日付型 | `timestamp` | `integer`（UNIX timestamp ミリ秒）or `text`（ISO 8601） |
| JSON 型 | `jsonb` | `text`（JSON.stringify） + Drizzle の `mode: "json"` |
| 配列型 | `text[]` 等 | 不可。JSON で保持 or 別テーブル化 |
| 全文検索 | `tsvector` | FTS5 拡張 |
| トランザクション | 強い | サポートあり、ただし libSQL の制約 |
| RLS | あり | **なし**（API 層で代替） |

### 旧 Prisma schema からの主な書き換え

| Prisma | Drizzle |
|---|---|
| `@id @default(dbgenerated("gen_random_uuid()")) @db.Uuid` | `text("id").primaryKey().$defaultFn(() => uuidv7())` |
| `@default(now())` | `integer({ mode: "timestamp_ms" }).default(sql\`(unixepoch() * 1000)\`)` |
| `enum FocusLevel { high medium low }` | `text("focus_level", { enum: ["high", "medium", "low"] })` |
| `@updatedAt` | アプリ側で `Date.now()` を set（Drizzle の computed default は限定的） |
| `@@index([userId])` | `index("idx_user_id").on(table.userId)` |
| `@@unique([userId, taskId, startedAt])` | `uniqueIndex("uq_x").on(table.userId, table.taskId, table.startedAt)` |
| `Cascade onDelete` | `references(() => users.id, { onDelete: "cascade" })` |

---

## 9. ユニーク制約

### time_entries: `uq_time_entry_session`

```ts
// src/external/db/drizzle.ts (抜粋)
import { uniqueIndex } from "drizzle-orm/sqlite-core";

export const timeEntries = sqliteTable(
  "time_entries",
  {
    // ...
  },
  (t) => [uniqueIndex("uq_time_entry_session").on(t.userId, t.taskId, t.startedAt)],
);
```

**目的**: ポモドーロの二重記録防止。同一セッションの重複 INSERT を DB レベルで防止。

---

## 10. シードデータ

開発用のダミーデータを `drizzle/seed.ts` で管理する想定。ペルソナ別にファイルを分割する。

> **実装状況（Phase 3c 時点）**: 新スタックの seed は **未実装**（`db:seed` は予定）。旧 `prisma/seed/`（8ファイル・約1100行）を移植する独立タスクとして切り出す。**3c のスキーマ移行には含めない**。
>
> **移植の前提**: 旧 seed は Supabase Auth の `admin.createUser` でユーザーを作っていた。新スタックでは **Better Auth の `signUpEmail` 経由でユーザーを作成する必要がある**（パスワードハッシュ + `account` レコードを正しく作らないとログイン不能）。このユーザー作成設計は認証・API 実装（**Phase 3d**）と密接に絡むため、seed 移植は 3d 以降に着手する。
>
> スキーマ整合自体は問題ない（旧 `nextAction` の JSON 文字列は新 `text` カラムに収まり、新規 `goalSnapshot` は nullable で未使用でも可）。

### ペルソナ（旧スタックから維持）

| ペルソナ | メール | 用途 |
|---------|--------|------|
| パワーユーザー | test001@sample.com | インサイト・振り返りの充実表示 |
| 新規ユーザー | test002@sample.com | オンボーディング・空状態の確認 |
| カジュアルユーザー | test003@sample.com | 機能ゲート解放の境目テスト |

### 想定ファイル構成（移植後）

```
drizzle/
├── seed.ts                      # エントリポイント + ローカル限定の環境ガード
└── seed/
    ├── auth.ts                  # Better Auth signUpEmail でユーザー作成 + cleanup
    ├── client.ts                # Drizzle Client + Better Auth インスタンス
    ├── helpers.ts               # 日付・ランダム等のユーティリティ
    ├── types.ts                 # ペルソナ・データ定義の型
    └── personas/
        ├── power-user.ts        # 5週分の time_entries / weekly_reviews を動的生成
        ├── new-user.ts          # 空状態
        └── casual-user.ts       # 機能ゲート境界
```

---

## 11. 設計方針

- インサイト・月次ダイジェスト・成長レポートなどの**分析データは DB に保存せず、API でリクエスト時に都度計算する**（既存方針を維持）
- カラム追加は必要最小限。集計データはすべてサーバーサイド計算で導出
- 旧スタックのテーブル設計は **基本的にそのまま新スタックに翻訳**する（破壊的変更は最小限）
- ただし旧スタックの Postgres 固有機能（Enum・UUID・JSONB）は SQLite 互換に書き換え

---

## 12. 旧スタックからの移行マッピング

| 旧 (Prisma + Supabase PG) | 新 (Drizzle + Turso) |
|---|---|
| `prisma/schema.prisma` | `src/external/db/drizzle.ts` |
| `prisma/migrations/` | `drizzle/` |
| `prisma.config.ts` | `drizzle.config.ts` |
| `src/external/client/db/prisma.ts` | `src/external/db/drizzle.ts`（schema と統合 or 分離は実装時に判断） |
| `prisma migrate dev` | `npm run db:generate` + `npm run db:migrate` |
| `prisma generate` | 不要（Drizzle は生成物なし、型推論のみ） |
| RLS ポリシー SQL | API 層の userId フィルタに置き換え |
| `gen_random_uuid()` | `uuidv7()`（アプリ側） |
| Enum 型 | text + CHECK 制約 or TS Union 型 |

---

## 関連ドキュメント

- [drizzle-conventions.md](./drizzle-conventions.md) — Drizzle スキーマ命名規則・型推論パターン・migration 詳細
- [api-routes.md](./api-routes.md) — Hono からの Drizzle 呼び出しパターン
- [auth.md](./auth.md) — Better Auth による user/session テーブル管理
- [better-auth-setup.md](./better-auth-setup.md) — Better Auth + Drizzle adapter のセットアップ

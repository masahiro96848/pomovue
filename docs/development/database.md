# データベース設計

**更新日**: 2026-05-31
**対象スタック**: Turso (libSQL) + Drizzle ORM + Drizzle Kit

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの DB 設計と運用を定義する。スキーマ定義の詳細・命名規約・migration 運用の規約は [drizzle-conventions.md](./drizzle-conventions.md) に分離。

旧スタック（Supabase PostgreSQL + Prisma 7）からの段階的移行は #482 関連 Issue で進行中。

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

- Turso は 1 アカウントで複数 DB を作成できる（`turso db create pomovue-preview`）。本番スキーマから派生する場合は `turso db create preview --from-db <prod-db>`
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

| コマンド | 用途 |
|---------|------|
| `npm run db:generate` | スキーマ変更から migration SQL を生成（`drizzle-kit generate`） |
| `npm run db:migrate` | ローカル DB にマイグレーション適用 |
| `npm run db:push` | スキーマ → DB に直接反映（開発時の即時反映用、本番では使わない） |
| `npm run db:studio` | Drizzle Studio で GUI 確認 |
| `npm run db:migrate:dev` | preview 環境への適用（dev DB） |
| `npm run db:migrate:prod` | 本番への適用 |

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

---

## 5. RLS（Row Level Security）の代替

旧スタック（PostgreSQL + Supabase）では RLS を多層防御として使用していたが、**Turso (SQLite ベース) には RLS の概念がない**。

### 代わりの設計

| 防御層 | 実装方法 |
|---|---|
| **API 層での認証** | Hono の `auth` middleware（Better Auth）で `userId` を `c.set("userId", ...)` |
| **クエリ層での userId フィルタ** | server/_logic 内で必ず `where(eq(table.userId, ctx.userId))` を付ける |
| **型レベルでの強制（将来）** | _logic 関数の引数で `userId` を必須にし、引数なしクエリを禁止する eslint ルール検討 |

旧スタックの「Prisma + RLS による多層防御」の RLS 部分を、**Drizzle のクエリ層 + コードレビューでの徹底** に置き換える。

---

## 6. 論理削除（ソフトデリート）

旧スタックと同じ思想を維持：

| 状態 | `deletedAt` |
|------|-------------|
| アクティブ | `null` |
| 論理削除済み | 削除日時 |

### 退会フロー（新スタック）

1. `db.update(users).set({ deletedAt: new Date() }).where(eq(users.id, userId))` で論理削除
2. Better Auth セッション破棄
3. Better Auth 経由で auth 系テーブルから物理削除（Drizzle adapter 経由）
4. 関連データ（goals, tasks 等）は `users` に紐づいたまま保持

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

export const timeEntries = sqliteTable("time_entries", {
  // ...
}, (table) => ({
  uqSession: uniqueIndex("uq_time_entry_session").on(table.userId, table.taskId, table.startedAt),
}));
```

**目的**: ポモドーロの二重記録防止。同一セッションの重複 INSERT を DB レベルで防止。

---

## 10. シードデータ

開発用のダミーデータを `drizzle/seed.ts` で管理する。ペルソナ別にファイルを分割。

```bash
npm run db:seed     # シードデータを投入
```

### ペルソナ（既存維持）

| ペルソナ | メール | 用途 |
|---------|--------|------|
| パワーユーザー | test001@sample.com | インサイト・振り返りの充実表示 |
| 新規ユーザー | test002@sample.com | オンボーディング・空状態の確認 |
| カジュアルユーザー | test003@sample.com | 機能ゲート解放の境目テスト |

### ファイル構成

```
drizzle/
├── seed.ts                      # エントリポイント
└── seed/
    ├── auth.ts                  # Better Auth ユーザー作成・削除
    ├── client.ts                # Drizzle / Better Auth クライアント
    ├── helpers.ts               # ユーティリティ関数
    ├── types.ts                 # 型定義
    └── personas/
        ├── power-user.ts
        ├── new-user.ts
        └── casual-user.ts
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

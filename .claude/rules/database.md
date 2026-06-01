---
description: Drizzle スキーマやマイグレーション、外部連携層を変更するときのルール
globs:
  - "src/external/db/**/*.ts"
  - "drizzle/**"
  - "drizzle.config.ts"
---

# データベース開発ルール（Drizzle + Turso）

@docs/development/database.md
@docs/development/drizzle-conventions.md

## ディレクトリ構成

```
drizzle/                     # migration SQL の出力先（コミット対象）
├── 0000_initial.sql
└── meta/                    # Drizzle Kit メタファイル

src/external/db/
├── drizzle.ts               # 全テーブル + リレーション + 型エクスポート
└── helpers/                 # 任意（timestamps.ts, uuid.ts 等の共通カラム）

drizzle.config.ts            # Drizzle Kit 設定
```

## マイグレーション手順

1. `src/external/db/drizzle.ts` を編集
2. `npm run db:generate -- --name {説明}` で migration SQL を生成（`drizzle/` に出力）
3. 生成された SQL の中身を確認（破壊的変更がないか等）
4. `npm run db:migrate` でローカル DB に適用
5. `docs/development/database.md` / `drizzle-conventions.md` を更新

- 手書き SQL が必要な変更（CHECK 制約・データ移行等）は `--custom` フラグで空 SQL を生成して追記
- **本番では `db:push` を使わない**（スキーマと migration history がずれる）。`db:migrate:prod` を使う

## 命名規則

| 対象 | 規約 | 例 |
|---|---|---|
| DB テーブル名 | snake_case（複数形） | `time_entries` |
| DB カラム名 | snake_case | `user_id`, `created_at` |
| Drizzle テーブル変数 | camelCase（複数形） | `timeEntries`, `users` |
| Drizzle カラム参照 | camelCase | `users.userId`, `users.createdAt` |
| index / unique 名 | snake_case + プレフィックス | `idx_user_id` / `uq_session` |

`sqliteTable("snake_case", { ... })` で DB 側は snake_case を明示、TS 変数は camelCase。

## SQLite（Turso）の注意

- **RLS がない**。認可は API 層（`server/_logic` の Drizzle クエリで `userId` フィルタ徹底）で担保する
- id は `uuidv7()` をアプリ側で生成、日付は `integer({ mode: "timestamp_ms" })`、Enum は `text("col", { enum: [...] })`、JSON は `text("col", { mode: "json" }).$type<T>()`
- 論理削除は `deletedAt`（null = アクティブ）

## 型・バリデーション連携

- Select / Insert 型は `InferSelectModel` / `InferInsertModel` で取得
- Valibot スキーマは `drizzle-valibot` の `createInsertSchema` / `createSelectSchema` で生成し、Hono の Valibot middleware と一貫させる
- API 入出力の契約は `api-spec/openapi.yaml`（Spec-first）が Source of Truth

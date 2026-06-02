# Drizzle 規約

**更新日**: 2026-06-01

Drizzle ORM のスキーマ定義・命名・migration 運用の規約をまとめる。全体方針は [database.md](./database.md) を参照。実装済みのテーブル一覧は [database.md §0](./database.md) を参照。

---

## 1. ファイル配置

```
src/external/db/
├── drizzle.ts                  # 全テーブル + リレーション + 型エクスポート
└── helpers/                    # 任意（共通ヘルパー）
    ├── timestamps.ts           # createdAt / updatedAt の共通カラム
    └── uuid.ts                 # UUID 生成ヘルパー
```

`drizzle.ts` 1 ファイルに全テーブルを書く（Pomovue 規模なら分割不要）。将来テーブル数が増えたらドメイン単位で `tables/{domain}.ts` に分割を検討する。

---

## 2. 命名規則

| 対象 | 規約 | 例 |
|------|------|-----|
| DB テーブル名 | snake_case（複数形） | `time_entries` |
| DB カラム名 | snake_case | `user_id`, `created_at` |
| Drizzle テーブル変数 | camelCase（複数形） | `timeEntries`, `users` |
| Drizzle カラム参照 | camelCase | `users.userId`, `users.createdAt` |
| リレーション変数 | テーブルと同じ camelCase（複数形 / 単数形は関係に合わせる） | `goalsRelations`, `userRelations` |
| index / unique 名 | snake_case + プレフィックス | `idx_user_id` / `uq_session` |

> **例外: `user` テーブルは単数形**。認証の `user` / `session` / `account` / `verification` は Better Auth コアスキーマ（`src/external/auth/schema.ts`）で、変数・DB 名とも単数形。app 固有のドメインテーブル（`goals` / `tasks` 等）のみ複数形ルールに従う。

`sqliteTable("snake_case", { fields })` のように **DB 側は snake_case で明示**、TS 変数は camelCase。Drizzle はカラム名引数も snake_case で明示する：

```ts
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  userName: text("user_name").notNull(),       // ← TS は userName、DB は user_name
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
```

---

## 3. 共通カラム

### id（UUID v7 推奨）

UUID v7 は時系列ソート可能で SQLite のインデックス効率が良い。

```ts
import { sql } from "drizzle-orm";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { uuidv7 } from "uuidv7";

export const goals = sqliteTable("goals", {
  id: text("id").primaryKey().$defaultFn(() => uuidv7()),
  // ...
});
```

### timestamps（createdAt / updatedAt）

共通ヘルパーで定義。

```ts
// src/external/db/helpers/timestamps.ts
import { sql } from "drizzle-orm";
import { integer } from "drizzle-orm/sqlite-core";

export const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`)
    .$onUpdate(() => new Date()),  // INSERT/UPDATE 時に自動更新
};
```

```ts
// 各テーブルで spread
export const goals = sqliteTable("goals", {
  id: text("id").primaryKey().$defaultFn(() => uuidv7()),
  name: text("name").notNull(),
  ...timestamps,
});
```

### deletedAt（論理削除対応テーブル）

```ts
deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),  // null = アクティブ
```

---

## 4. リレーション定義

Drizzle では「テーブル定義」と「リレーション宣言」が分離する。

```ts
import { relations } from "drizzle-orm";

export const users = sqliteTable("users", { id: text("id").primaryKey() /* ... */ });
export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  // ...
});

// リレーション宣言
export const userRelations = relations(users, ({ many }) => ({
  goals: many(goals),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  user: one(users, { fields: [goals.userId], references: [users.id] }),
  tasks: many(tasks),
}));
```

### Drizzle Query API でリレーション取得

```ts
const userWithGoals = await db.query.users.findFirst({
  where: eq(users.id, userId),
  with: { goals: { with: { tasks: true } } },
});
```

---

## 5. 型推論パターン

### Select / Insert 型の取得

```ts
import type { InferSelectModel, InferInsertModel } from "drizzle-orm";

export type Goal = InferSelectModel<typeof goals>;
export type NewGoal = InferInsertModel<typeof goals>;
```

これで `Goal` は SELECT 結果の型、`NewGoal` は INSERT 用の型（NOT NULL の default 付きは optional になる）。

### Valibot / Zod スキーマ連動

`drizzle-valibot` を使えばスキーマから Valibot バリデータを自動生成可能：

```ts
import { createInsertSchema, createSelectSchema } from "drizzle-valibot";

export const insertGoalSchema = createInsertSchema(goals);
export const selectGoalSchema = createSelectSchema(goals);
```

これで Hono の Valibot middleware と一貫した型検証が可能。

---

## 6. インデックス・制約

第2引数のコールバックは **配列を返す形式** `(t) => [...]` で統一する（実装は drizzle-orm 0.45.x のこの形）。

### 単一インデックス

```ts
import { index } from "drizzle-orm/sqlite-core";

export const goals = sqliteTable(
  "goals",
  {
    // ...
  },
  (t) => [index("idx_goals_user_id").on(t.userId)],
);
```

### 複合インデックス

```ts
(t) => [index("idx_tasks_user_scheduled").on(t.userId, t.scheduledDate)]
```

### ユニーク + 通常インデックスの併用

```ts
import { index, uniqueIndex } from "drizzle-orm/sqlite-core";

(t) => [
  uniqueIndex("uq_time_entry_session").on(t.userId, t.taskId, t.startedAt),
  index("idx_time_entries_user_started").on(t.userId, t.startedAt),
]
```

### CHECK 制約

```ts
import { check } from "drizzle-orm/sqlite-core";

(t) => [check("weekly_goal_range", sql`${t.weeklyPomodoroGoal} BETWEEN 1 AND 50`)]
```

---

## 7. Enum の扱い

SQLite には Enum 型がないため、`text` + Drizzle の `{ enum: [...] }` で型を絞る：

```ts
focusLevel: text("focus_level", { enum: ["high", "medium", "low"] }),
```

これで TS 側で `"high" | "medium" | "low"` の型推論が効く。CHECK 制約も付けたい場合は別途追加。

---

## 8. JSON カラム

```ts
import type { InferSelectModel } from "drizzle-orm";

type WeeklyReviewMeta = { reflectionDuration: number; tags: string[] };

export const weeklyReviews = sqliteTable("weekly_reviews", {
  // ...
  meta: text("meta", { mode: "json" }).$type<WeeklyReviewMeta>(),
});
```

`mode: "json"` を指定すると Drizzle が自動で JSON.parse / stringify する。`$type<T>()` で TS 型を強制。

---

## 9. Migration ワークフロー詳細

### 開発フロー

```bash
# 1. src/external/db/drizzle.ts を編集
# 2. migration SQL を生成
npm run db:generate -- --name add_user_settings
# → drizzle/0007_add_user_settings.sql が出力される

# 3. SQL の中身を確認（破壊的変更がないかレビュー）
cat drizzle/0007_add_user_settings.sql

# 4. ローカル DB に適用
npm run db:migrate

# 5. テスト・動作確認

# 6. コミット → PR
git add drizzle/ src/external/db/drizzle.ts
git commit -m "feat: add user settings table"
```

### カスタム SQL（手書き）

Drizzle Kit で自動生成できない変更（CHECK 制約の追加、データ移行 SQL 等）は `--custom` フラグで空の SQL を作成：

```bash
npm run db:generate -- --custom --name backfill_xxx
# → drizzle/0008_backfill_xxx.sql が空で生成される
# → 手書きで SQL を追加
```

### ロールバック（down migration なし）

Drizzle Kit は **down migration を生成しない**（unidirectional）。`drizzle-kit rollback` も存在しない。状況別に対応する。

| 状況 | コマンド / 対応 |
|---|---|
| 生成しただけで未適用の migration を捨てたい | `npm run db:drop`（対話式で migration ファイルを履歴から削除。DB は触らない） |
| ローカルだけ適用済み → やり直したい | `npm run db:reset`（全テーブル削除 → 再 migrate） |
| 共有/本番に適用済みを取り消したい | 逆操作の**新しい前進 migration** を書く（`db:generate -- --custom` で空 SQL を作り手書き）。過去の migration は編集・削除しない |

```bash
# 未適用 migration の取り消し（ファイル削除のみ）
npm run db:drop

# 適用済みを打ち消す前進 migration を作る（例: 追加カラムの DROP）
npm run db:generate -- --custom --name revert_xxx
# → 生成された空 SQL に逆操作を手書き
```

> 共有された migration は **イミュータブル**。巻き戻しも常に新しい前進 migration として表現する。

### リセット（ローカル初期化）

スキーマを大きく作り変えた直後や適用が中途半端になった時、ローカル DB を作り直す。

```bash
npm run db:reset   # 全テーブル DROP → db:migrate を 0000 から再適用
```

- 実体は `scripts/db-reset.mjs`。接続先がローカル（`http://127.0.0.1` / `localhost` / `file:` / `:memory:`）でなければ中止し、本番初期化を防ぐ
- 破壊を伴わず履歴の整合性だけ見たい場合は `npm run db:check`

### 本番適用

```bash
npm run db:migrate:prod   # 本番 Turso DB に適用
```

CI/CD で自動化する場合は GitHub Actions 等で `db:migrate:prod` を実行する。

---

## 10. クエリパターン

### 取得（SELECT）

```ts
import { eq, and, isNull } from "drizzle-orm";

const goal = await db
  .select()
  .from(goals)
  .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
  .get();   // 1 件取得

const userGoals = await db
  .select()
  .from(goals)
  .where(eq(goals.userId, userId))
  .all();   // 全件取得
```

### Query API（リレーション付き）

```ts
const userWithGoals = await db.query.users.findFirst({
  where: and(eq(users.id, userId), isNull(users.deletedAt)),
  with: { goals: { with: { tasks: true } } },
});
```

### INSERT

```ts
const newGoal = await db.insert(goals).values({
  id: uuidv7(),
  userId,
  name: "Phase 3 PoC",
}).returning().get();
```

### UPDATE

```ts
await db.update(goals)
  .set({ name: "新しい名前" })
  .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));
```

### DELETE

```ts
await db.delete(goals)
  .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));
```

### **userId フィルタの徹底**

RLS がないため、**全クエリで `where(eq(table.userId, ctx.userId))` を必ず付ける**。これが新スタックでの最重要セキュリティ規約。

```ts
// ❌ 悪い例：userId フィルタなし
const goal = await db.select().from(goals).where(eq(goals.id, goalId)).get();

// ✅ 良い例：userId フィルタあり
const goal = await db.select().from(goals)
  .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
  .get();
```

---

## 11. テスト

server/_logic 配下の純粋関数は Drizzle client を引数で受け取る設計のため、テスト時はモック or in-memory libSQL を渡せる。

```ts
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

const memoryClient = createClient({ url: ":memory:" });
const testDb = drizzle(memoryClient, { schema });

await testDb.run(/* migration SQL を適用 */);
await testDb.insert(goals).values({ /* ... */ });

const result = await fetchGoalsByUser(testDb, "test-user-id");
expect(result).toHaveLength(1);
```

詳細は [testing.md](./testing.md) を参照。

---

## 関連ドキュメント

- [database.md](./database.md) — DB 全体方針・接続構成・RLS 代替・SQLite 制約
- [api-routes.md](./api-routes.md) — Hono からの Drizzle 呼び出しパターン
- [better-auth-setup.md](./better-auth-setup.md) — Better Auth + Drizzle adapter
- [testing.md](./testing.md) — Drizzle のテストパターン

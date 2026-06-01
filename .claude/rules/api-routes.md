---
description: API（Hono / src/server/）を実装・修正するときのルール
globs:
  - "src/server/**/*.ts"
  - "api-spec/openapi.yaml"
---

# API 開発ルール（Hono + Spec-first OpenAPI）

@docs/development/api-routes.md

## ディレクトリ構成

```
src/server/
├── index.ts                  # Hono アプリエントリ（middleware 適用 + route マウント）
├── middleware/
│   ├── auth.ts               # Better Auth セッション検証 → c.set("userId")
│   ├── db.ts                 # per-request Drizzle Client → c.set("db")
│   ├── cache.ts              # Cache-Control ヘッダ
│   └── error.ts              # エラーハンドリング + 統一フォーマット
├── routes/                   # endpoint 別ハンドラ（薄い HTTP 層）
│   ├── goals.ts              #   GET/POST /api/goals, GET/PATCH/DELETE /api/goals/:id
│   ├── tasks.ts
│   ├── insights.ts
│   ├── weekly-reviews.ts
│   └── ...
├── _logic/                   # 純粋ロジック（Drizzle Client を第1引数で受ける）
│   ├── goals/
│   │   ├── fetch-goals.ts
│   │   └── create-goal.ts
│   └── insights/
└── better-auth.ts            # Better Auth インスタンス（Drizzle adapter）
```

## 大原則: Spec-first

**`api-spec/openapi.yaml` が API の契約（Source of Truth）。** 仕様を先に編集してから Hono ルートを実装する。
詳細は `docs/development/openapi-workflow.md` を参照。

## 必須パターン

- **薄いルート**: `routes/*.ts` は HTTP concern（認証・バリデーション・レスポンス整形）のみ。集計・トランザクション・複雑な DB 操作は `server/_logic/{domain}/` に抽出する
- **`_logic` は純粋関数**: 第1引数で Drizzle Client（`c.get("db")`）、第2引数以降で `userId` 等のドメイン値を受ける（注入。import しない）
- **認証**: `auth` middleware で Better Auth セッションを検証し `c.set("userId", ...)`。ルート側は `c.get("userId")` を使う
- **バリデーション**: Valibot（`@hono/valibot-validator` の `vValidator("json", schema)`）で入力検証。`c.req.valid("json")` で型付き入力を取得
- **レスポンス**: 成功は `c.json({ data })`、エラーは `c.json({ error: { code, message } }, status)`
- **userId フィルタの徹底**: SQLite に RLS がないため `_logic` 内の全クエリで `where(and(..., eq(table.userId, userId)))` を必ず付ける（最重要セキュリティ規約）

```ts
// src/server/routes/goals.ts
import { Hono } from "hono";
import { vValidator } from "@hono/valibot-validator";
import * as v from "valibot";

import { fetchGoalsByUser } from "@server/_logic/goals/fetch-goals";
import { createGoal } from "@server/_logic/goals/create-goal";

const app = new Hono<AppEnv>();

app.get("/", async (c) => {
  const goals = await fetchGoalsByUser(c.get("db"), c.get("userId"));
  return c.json({ data: goals });
});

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

## ドキュメント更新

- エンドポイントを追加・変更した場合 → **先に `api-spec/openapi.yaml`** を更新 → `docs/development/api-routes.md` を更新

# Better Auth セットアップ

**更新日**: 2026-05-31
**対象スタック**: Better Auth + Drizzle（Turso）+ Hono on Cloudflare Workers

---

## 0. このドキュメントの位置づけ

[auth.md](./auth.md) で定義した認証方針を、実装手順として具体化する。Drizzle adapter の設定・Hono 統合・OpenAPI security 定義を扱う。

---

## 1. 依存インストール

```bash
npm install better-auth
```

Drizzle / Turso は [database.md](./database.md) のセットアップ済みを前提とする。

---

## 2. Better Auth インスタンス

Cloudflare Workers では環境変数が **request スコープ**（`c.env`）のため、auth インスタンスを **ファクトリ関数**で request ごとに生成する。

```ts
// src/server/better-auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";

import * as schema from "@external/db/drizzle";

import type { Bindings } from "./types";

export const createAuth = (env: Bindings) => {
  const client = createClient({
    url: env.TURSO_DATABASE_URL,
    authToken: env.TURSO_AUTH_TOKEN,
  });
  const db = drizzle(client, { schema });

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: { enabled: true },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    plugins: [bearer()], // Mobile 向け Bearer Token 認証
  });
};
```

---

## 3. Drizzle スキーマ（user / session / account / verification）

Better Auth が要求する標準テーブルを Drizzle で定義する。`user` テーブルにはアプリ固有の拡張フィールド（`deletedAt`, `weeklyPomodoroGoal` 等）を追加する。

```ts
// src/external/db/drizzle.ts（抜粋）
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  // アプリ拡張
  deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  weeklyPomodoroGoal: integer("weekly_pomodoro_goal"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  providerId: text("provider_id").notNull(),
  accountId: text("account_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
```

> 正確なカラム定義は Better Auth のバージョンに追従する。`npx @better-auth/cli generate` でスキーマ雛形を出力し、Drizzle 定義に取り込むと安全。命名規約は [drizzle-conventions.md](./drizzle-conventions.md) に従う。

---

## 4. Hono 統合

### 4.1 auth handler の委譲

`/api/auth/*` を Better Auth に丸ごと委譲する。

```ts
// src/server/routes/auth.ts
import { Hono } from "hono";
import { createAuth } from "../better-auth";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

app.on(["POST", "GET"], "/*", (c) => {
  const auth = createAuth(c.env);
  return auth.handler(c.req.raw);
});

export default app;
```

### 4.2 auth middleware（セッション検証）

```ts
// src/server/middleware/auth.ts
import { createAuth } from "../better-auth";

import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

export const authMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const auth = createAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!session || session.user.deletedAt) {
    return c.json({ error: { code: "unauthorized", message: "未認証です" } }, 401);
  }

  c.set("userId", session.user.id);
  c.set("sessionId", session.session.id);
  await next();
};
```

### 4.3 適用順（index.ts）

```ts
app.route("/api/auth", authRoutes);     // 認証不要（Better Auth 委譲）
app.use("/api/*", authMiddleware);      // 以降は認証必須
app.route("/api/goals", goals);
// ...
```

`/api/auth/*` は認証不要なので authMiddleware より前に登録する。

---

## 5. OpenAPI security 定義

`api-spec/openapi.yaml` の `securitySchemes` に Cookie / Bearer を定義し、全エンドポイントに適用する（[openapi-workflow.md](./openapi-workflow.md) 参照）。

```yaml
components:
  securitySchemes:
    Cookie:
      type: apiKey
      in: cookie
      name: better-auth.session_token
    Bearer:
      type: http
      scheme: bearer

security:
  - Cookie: []
  - Bearer: []
```

認証不要なエンドポイント（`/api/auth/sign-up` 等）は `security: []` で上書きする。

---

## 6. 環境変数

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `BETTER_AUTH_SECRET` | Secret | セッション署名鍵（`openssl rand -base64 32` 等で生成） |
| `BETTER_AUTH_URL` | vars | Better Auth のベース URL |
| `GOOGLE_CLIENT_ID` | Secret | Google OAuth クライアント ID |
| `GOOGLE_CLIENT_SECRET` | Secret | Google OAuth クライアントシークレット |

- ローカルは `.dev.vars`、preview / 本番は `wrangler secret put`（[infrastructure.md](../overview/infrastructure.md) 参照）
- Google Cloud Console の「承認済みリダイレクト URI」に Better Auth の callback（`<BETTER_AUTH_URL>/api/auth/callback/google`）を登録する

---

## 7. 開発フロー

```
1. src/external/db/drizzle.ts に user/session/account/verification を定義
   （npx @better-auth/cli generate で雛形を確認）
2. npm run db:generate → npm run db:migrate でテーブル作成
3. src/server/better-auth.ts に createAuth ファクトリを実装
4. routes/auth.ts と middleware/auth.ts を実装、index.ts に適用順で配線
5. api-spec/openapi.yaml に securitySchemes を定義
6. Hono Test でサインアップ → セッション付きリクエストの 200 を確認
```

---

## 関連ドキュメント

- [auth.md](./auth.md) — 認証・認可の設計方針
- [database.md](./database.md) — Drizzle スキーマ・退会時の物理削除
- [api-routes.md](./api-routes.md) — auth middleware の組み込み位置
- [openapi-workflow.md](./openapi-workflow.md) — security 定義とクライアント生成

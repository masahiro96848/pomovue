import { swaggerUI } from "@hono/swagger-ui";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";

import openApiSpec from "../../api-spec/openapi.yaml";
import { createAuth } from "./better-auth";

type Bindings = {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL?: string;
  ENABLE_API_DOCS?: string;
};

type Variables = {
  userId: string;
};

type AppEnv = { Bindings: Bindings; Variables: Variables };

const app = new Hono<AppEnv>();

const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const auth = createAuth(c.env);
  const sessionData = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!sessionData) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "認証が必要です" } }, 401);
  }

  c.set("userId", sessionData.user.id);
  return next();
});

app.get("/", (c) => c.json({ ok: true, service: "pomovue" }));

// API ドキュメント（開発時のみ）。仕様は api-spec/openapi.yaml が Source of Truth
const requireDocsEnabled = createMiddleware<AppEnv>(async (c, next) => {
  if (c.env.ENABLE_API_DOCS !== "true") return c.notFound();
  return next();
});

app.get("/api-spec/openapi.yaml", requireDocsEnabled, (c) =>
  c.body(openApiSpec, 200, { "Content-Type": "application/yaml" }),
);
app.get("/docs", requireDocsEnabled, swaggerUI({ url: "/api-spec/openapi.yaml" }));

// Better Auth: sign-up / sign-in / get-session / sign-out 等を一括ハンドル
app.on(["GET", "POST"], "/api/auth/*", (c) => {
  const auth = createAuth(c.env);
  return auth.handler(c.req.raw);
});

// 認証必須: 現在のセッションユーザー
app.get("/api/me", requireAuth, (c) => c.json({ data: { userId: c.get("userId") } }));

export default app;

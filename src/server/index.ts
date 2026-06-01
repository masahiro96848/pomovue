import { swaggerUI } from "@hono/swagger-ui";
import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { uuidv7 } from "uuidv7";

import openApiSpec from "../../api-spec/openapi.yaml";
import { pocPings } from "../external/db/drizzle";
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

const getDb = (env: Bindings) => {
  const client = createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
  return drizzle(client);
};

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

app.get("/api/_poc/pings", async (c) => {
  const db = getDb(c.env);
  const rows = await db.select().from(pocPings);
  return c.json({ data: rows });
});

app.post("/api/_poc/pings", async (c) => {
  const body = await c.req.json<{ message?: string }>();
  const db = getDb(c.env);
  const row = { id: uuidv7(), message: body.message ?? "hello", createdAt: new Date() };
  await db.insert(pocPings).values(row);
  return c.json({ data: row }, 201);
});

export default app;

import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql";
import { createMiddleware } from "hono/factory";

import * as schema from "@external/db/drizzle";

import type { AppEnv } from "../types";

// リクエスト毎に Drizzle Client を生成し c.set("db") する。
// Workers では env がリクエスト毎に渡るため接続もリクエストスコープで作る。
export const dbMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const client = createClient({
    url: c.env.TURSO_DATABASE_URL,
    authToken: c.env.TURSO_AUTH_TOKEN,
  });
  c.set("db", drizzle(client, { schema }));
  return next();
});

import { createMiddleware } from "hono/factory";

import { createDb } from "../lib/create-db";

import type { AppEnv } from "../types";

// リクエスト毎に Drizzle Client を生成し c.set("db") する。
// 生成ロジックは createDb に集約し、Cron（scheduled）と共有する。
export const dbMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  c.set("db", createDb(c.env));
  return next();
});

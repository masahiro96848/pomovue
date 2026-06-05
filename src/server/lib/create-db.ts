import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql";

import * as schema from "@external/db/drizzle";

import type { AppEnv, Db } from "../types";

// env から Drizzle Client を生成する。
// HTTP リクエスト（dbMiddleware）と Cron（scheduled）の双方から使う共通ロジック。
// Workers では env がリクエスト/起動ごとに渡るため接続もその都度作る。
export const createDb = (env: AppEnv["Bindings"]): Db => {
  const client = createClient({
    url: env.TURSO_DATABASE_URL,
    authToken: env.TURSO_AUTH_TOKEN,
  });
  return drizzle(client, { schema });
};

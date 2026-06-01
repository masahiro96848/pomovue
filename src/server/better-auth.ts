import { createClient } from "@libsql/client/web";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/libsql";

import { account, session, user, verification } from "../external/auth/schema";

export type AuthEnv = {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL?: string;
};

// Workers では env がリクエスト毎に渡るため、auth インスタンスもリクエスト毎に生成する。
// 戻り値は betterAuth のジェネリック型（プラグイン込み）で手書き不能なため推論に任せる。
export const createAuth = (env: AuthEnv) => {
  const client = createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
  const db = drizzle(client);

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: { enabled: true },
    // Web は Cookie、Mobile（将来）は Bearer Token でセッションを扱う
    plugins: [bearer()],
  });
};

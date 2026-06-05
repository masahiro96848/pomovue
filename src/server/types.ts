import type * as schema from "@external/db/drizzle";
import type { LibSQLDatabase } from "drizzle-orm/libsql";

export type Db = LibSQLDatabase<typeof schema>;

type Bindings = {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL?: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  ENABLE_API_DOCS?: string;
  // FCM 送信用サービスアカウント（Worker のシークレット。クライアントへ公開しない）
  // ローカル/preview は .dev.vars、本番は wrangler secret put で設定する。
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
};

type Variables = {
  db: Db;
  userId: string;
};

export type AppEnv = { Bindings: Bindings; Variables: Variables };

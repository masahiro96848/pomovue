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
};

type Variables = {
  db: Db;
  userId: string;
};

export type AppEnv = { Bindings: Bindings; Variables: Variables };

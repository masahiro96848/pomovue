import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

import { user } from "@external/auth/schema";
import * as schema from "@external/db/drizzle";

import type { Db } from "@server/types";

export type TestDb = {
  db: Db;
  seedUser: (id: string) => Promise<void>;
};

// in-memory libSQL に migration を適用したテスト用 DB を生成する。
// db は server/_logic がそのまま受け取れる Db 型。seedUser で FK 先の user 行を用意する。
export const createTestDb = async (): Promise<TestDb> => {
  const client = createClient({ url: ":memory:" });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "drizzle" });

  const authDb = drizzle(client, { schema: { user } });
  const seedUser = async (id: string): Promise<void> => {
    const now = new Date();
    await authDb.insert(user).values({
      id,
      name: `Test User ${id}`,
      email: `${id}@example.com`,
      createdAt: now,
      updatedAt: now,
    });
  };

  return { db, seedUser };
};

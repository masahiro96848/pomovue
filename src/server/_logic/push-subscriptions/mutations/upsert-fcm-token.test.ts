import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { fcmTokens } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { upsertFcmToken } from "./upsert-fcm-token";

import type { TestDb } from "@/test/utils/create-test-db";

describe("upsertFcmToken", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("新規トークンを作成して返す", async () => {
    const row = await upsertFcmToken(ctx.db, "user-a", { token: "tok-1", userAgent: "Chrome" });

    expect(row.userId).toBe("user-a");
    expect(row.token).toBe("tok-1");
    expect(row.userAgent).toBe("Chrome");
  });

  it("userAgent 省略時は空文字になる", async () => {
    const row = await upsertFcmToken(ctx.db, "user-a", { token: "tok-1" });
    expect(row.userAgent).toBe("");
  });

  it("同一 (userId, token) の再送は userAgent を更新し行は増えない", async () => {
    await upsertFcmToken(ctx.db, "user-a", { token: "tok-1", userAgent: "Chrome" });
    const updated = await upsertFcmToken(ctx.db, "user-a", { token: "tok-1", userAgent: "Safari" });

    expect(updated.userAgent).toBe("Safari");

    const rows = await ctx.db
      .select()
      .from(fcmTokens)
      .where(and(eq(fcmTokens.userId, "user-a"), eq(fcmTokens.token, "tok-1")));
    expect(rows).toHaveLength(1);
  });

  it("別ユーザーの同一トークン文字列は別レコードになる", async () => {
    await upsertFcmToken(ctx.db, "user-a", { token: "tok-shared" });
    await upsertFcmToken(ctx.db, "user-b", { token: "tok-shared" });

    const rows = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.token, "tok-shared"));
    expect(rows).toHaveLength(2);
  });
});

import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { fcmTokens } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { deleteFcmToken } from "./delete-fcm-token";
import { upsertFcmToken } from "./upsert-fcm-token";

import type { TestDb } from "@/test/utils/create-test-db";

describe("deleteFcmToken", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のトークンを削除する", async () => {
    await upsertFcmToken(ctx.db, "user-a", { token: "tok-1" });
    await deleteFcmToken(ctx.db, "user-a", { token: "tok-1" });

    const rows = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.userId, "user-a"));
    expect(rows).toHaveLength(0);
  });

  it("存在しないトークンでもエラーにならない（冪等）", async () => {
    await expect(deleteFcmToken(ctx.db, "user-a", { token: "missing" })).resolves.toBeUndefined();
  });

  it("他ユーザーの同一トークン文字列は削除しない", async () => {
    await upsertFcmToken(ctx.db, "user-a", { token: "tok-shared" });
    await upsertFcmToken(ctx.db, "user-b", { token: "tok-shared" });

    await deleteFcmToken(ctx.db, "user-a", { token: "tok-shared" });

    const rows = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.token, "tok-shared"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.userId).toBe("user-b");
  });
});

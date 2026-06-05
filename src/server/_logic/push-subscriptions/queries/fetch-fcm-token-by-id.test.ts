import { beforeEach, describe, expect, it } from "vitest";

import { fcmTokens } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchFcmTokenById } from "./fetch-fcm-token-by-id";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchFcmTokenById", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人の指定 ID のトークンを返す", async () => {
    const [row] = await ctx.db
      .insert(fcmTokens)
      .values({ userId: "user-a", token: "token-a1" })
      .returning();

    const result = await fetchFcmTokenById(ctx.db, "user-a", row!.id);

    expect(result).toEqual({ id: row!.id, token: "token-a1" });
  });

  it("存在しない ID なら undefined", async () => {
    const result = await fetchFcmTokenById(ctx.db, "user-a", "missing-id");
    expect(result).toBeUndefined();
  });

  it("他ユーザーのトークン ID は返さない", async () => {
    const [row] = await ctx.db
      .insert(fcmTokens)
      .values({ userId: "user-b", token: "token-b1" })
      .returning();

    const result = await fetchFcmTokenById(ctx.db, "user-a", row!.id);

    expect(result).toBeUndefined();
  });
});

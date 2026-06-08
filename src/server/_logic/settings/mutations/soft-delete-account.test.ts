import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { user } from "@external/auth/schema";

import { createTestDb } from "@/test/utils/create-test-db";

import { softDeleteAccount } from "./soft-delete-account";

import type { TestDb } from "@/test/utils/create-test-db";

describe("softDeleteAccount", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
  });

  it("deletedAt をセットし ISO 文字列を返す", async () => {
    const result = await softDeleteAccount(ctx.db, "user-a");
    expect(typeof result.deletedAt).toBe("string");

    const rows = await ctx.db
      .select({ deletedAt: user.deletedAt })
      .from(user)
      .where(eq(user.id, "user-a"));
    expect(rows[0]?.deletedAt).toBeInstanceOf(Date);
    expect(rows[0]?.deletedAt?.toISOString()).toBe(result.deletedAt);
  });
});

import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchProfile } from "../queries/fetch-profile";

import { updateProfile } from "./update-profile";

import type { TestDb } from "@/test/utils/create-test-db";

describe("updateProfile", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
  });

  it("名前を更新して最新プロフィールを返す", async () => {
    const updated = await updateProfile(ctx.db, "user-a", { name: "新しい名前" });
    expect(updated?.name).toBe("新しい名前");

    const profile = await fetchProfile(ctx.db, "user-a");
    expect(profile?.name).toBe("新しい名前");
  });

  it("存在しないユーザーは undefined", async () => {
    const result = await updateProfile(ctx.db, "missing", { name: "x" });
    expect(result).toBeUndefined();
  });
});

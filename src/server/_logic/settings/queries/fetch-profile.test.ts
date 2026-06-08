import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchProfile } from "./fetch-profile";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchProfile", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
  });

  it("本人のプロフィールを返す（既定 timezone / goal は null）", async () => {
    const profile = await fetchProfile(ctx.db, "user-a");
    expect(profile).toMatchObject({
      id: "user-a",
      email: "user-a@example.com",
      name: "Test User user-a",
      timezone: "Asia/Tokyo",
      weeklyPomodoroGoal: null,
    });
    expect(typeof profile?.createdAt).toBe("string");
  });

  it("存在しないユーザーは undefined", async () => {
    const profile = await fetchProfile(ctx.db, "missing");
    expect(profile).toBeUndefined();
  });
});

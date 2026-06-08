import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../mutations";

import { fetchGoalById } from "./fetch-goal";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchGoalById", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のゴールを返す", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "対象" });

    const result = await fetchGoalById(ctx.db, "user-a", created.id);

    expect(result?.id).toBe(created.id);
  });

  it("他ユーザーのゴールは undefined", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "A のゴール" });

    const result = await fetchGoalById(ctx.db, "user-b", created.id);

    expect(result).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const result = await fetchGoalById(ctx.db, "user-a", "missing-id");
    expect(result).toBeUndefined();
  });
});

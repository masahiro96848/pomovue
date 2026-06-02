import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "./create-goal";
import { fetchGoalById } from "./fetch-goal";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchGoalById", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のゴールを id で取得できる", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "対象" });

    const result = await fetchGoalById(ctx.db, "user-a", created.id);

    expect(result?.id).toBe(created.id);
    expect(result?.name).toBe("対象");
  });

  it("他ユーザーのゴールは取得できない（undefined）", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "A のゴール" });

    const result = await fetchGoalById(ctx.db, "user-b", created.id);

    expect(result).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const result = await fetchGoalById(ctx.db, "user-a", "missing-id");
    expect(result).toBeUndefined();
  });
});

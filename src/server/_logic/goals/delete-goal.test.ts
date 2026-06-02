import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "./create-goal";
import { deleteGoal } from "./delete-goal";
import { fetchGoalById } from "./fetch-goal";

import type { TestDb } from "@/test/utils/create-test-db";

describe("deleteGoal", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のゴールを削除すると true を返し、実際に消える", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "削除対象" });

    const ok = await deleteGoal(ctx.db, "user-a", created.id);

    expect(ok).toBe(true);
    expect(await fetchGoalById(ctx.db, "user-a", created.id)).toBeUndefined();
  });

  it("他ユーザーのゴールは削除できず false（残る）", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "A のゴール" });

    const ok = await deleteGoal(ctx.db, "user-b", created.id);

    expect(ok).toBe(false);
    expect(await fetchGoalById(ctx.db, "user-a", created.id)).toBeDefined();
  });

  it("存在しない id は false", async () => {
    const ok = await deleteGoal(ctx.db, "user-a", "missing-id");
    expect(ok).toBe(false);
  });
});

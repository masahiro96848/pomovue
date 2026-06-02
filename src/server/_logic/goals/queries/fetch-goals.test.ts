import { beforeEach, describe, expect, it } from "vitest";

import { goals } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchGoalsByUser } from "./fetch-goals";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchGoalsByUser", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のゴールだけを返す（他ユーザーのゴールは含めない）", async () => {
    await ctx.db.insert(goals).values([
      { userId: "user-a", name: "A-1" },
      { userId: "user-a", name: "A-2" },
      { userId: "user-b", name: "B-1" },
    ]);

    const result = await fetchGoalsByUser(ctx.db, "user-a");

    expect(result).toHaveLength(2);
    expect(result.every((g) => g.userId === "user-a")).toBe(true);
  });

  it("status 指定時はその status のみに絞り込む", async () => {
    await ctx.db.insert(goals).values([
      { userId: "user-a", name: "active-1", status: "active" },
      { userId: "user-a", name: "completed-1", status: "completed" },
      { userId: "user-a", name: "archived-1", status: "archived" },
    ]);

    const result = await fetchGoalsByUser(ctx.db, "user-a", "completed");

    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe("completed-1");
  });

  it("createdAt の降順で返す", async () => {
    await ctx.db.insert(goals).values([
      { userId: "user-a", name: "古い", createdAt: new Date("2026-01-01") },
      { userId: "user-a", name: "新しい", createdAt: new Date("2026-06-01") },
      { userId: "user-a", name: "中間", createdAt: new Date("2026-03-01") },
    ]);

    const result = await fetchGoalsByUser(ctx.db, "user-a");

    expect(result.map((g) => g.name)).toEqual(["新しい", "中間", "古い"]);
  });

  it("ゴールが無ければ空配列", async () => {
    const result = await fetchGoalsByUser(ctx.db, "user-a");
    expect(result).toEqual([]);
  });
});

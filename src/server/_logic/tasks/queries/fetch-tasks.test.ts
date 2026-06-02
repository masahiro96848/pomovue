import { beforeEach, describe, expect, it } from "vitest";

import { goals, tasks } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchTasksByUser } from "./fetch-tasks";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchTasksByUser", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクだけを返す（他ユーザーは含めない）", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "A-1" },
      { userId: "user-a", title: "A-2" },
      { userId: "user-b", title: "B-1" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a");

    expect(result).toHaveLength(2);
    expect(result.every((t) => t.userId === "user-a")).toBe(true);
  });

  it("goalId 指定でそのゴールのタスクのみに絞り込む", async () => {
    await ctx.db.insert(goals).values([
      { id: "goal-1", userId: "user-a", name: "G1" },
      { id: "goal-2", userId: "user-a", name: "G2" },
    ]);
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "G1 のタスク", goalId: "goal-1" },
      { userId: "user-a", title: "G2 のタスク", goalId: "goal-2" },
      { userId: "user-a", title: "未紐付け" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", { goalId: "goal-1" });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("G1 のタスク");
  });

  it("status 指定でその status のみに絞り込む", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "未完了", status: "todo" },
      { userId: "user-a", title: "完了", status: "done" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", { status: "done" });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("完了");
  });

  it("createdAt の降順で返す", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "古い", createdAt: new Date("2026-01-01") },
      { userId: "user-a", title: "新しい", createdAt: new Date("2026-06-01") },
      { userId: "user-a", title: "中間", createdAt: new Date("2026-03-01") },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a");

    expect(result.map((t) => t.title)).toEqual(["新しい", "中間", "古い"]);
  });

  it("タスクが無ければ空配列", async () => {
    const result = await fetchTasksByUser(ctx.db, "user-a");
    expect(result).toEqual([]);
  });
});

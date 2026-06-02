import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../mutations";

import { fetchTaskById } from "./fetch-task";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchTaskById", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクを返す", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "対象" });

    const result = await fetchTaskById(ctx.db, "user-a", created.id);

    expect(result?.id).toBe(created.id);
  });

  it("他ユーザーのタスクは undefined", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "A のタスク" });

    const result = await fetchTaskById(ctx.db, "user-b", created.id);

    expect(result).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const result = await fetchTaskById(ctx.db, "user-a", "missing-id");
    expect(result).toBeUndefined();
  });
});

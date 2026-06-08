import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchTaskById } from "../queries";

import { createTask } from "./create-task";
import { deleteTask } from "./delete-task";

import type { TestDb } from "@/test/utils/create-test-db";

describe("deleteTask", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクを削除すると true を返し、実際に消える", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "削除対象" });

    const ok = await deleteTask(ctx.db, "user-a", created.id);

    expect(ok).toBe(true);
    expect(await fetchTaskById(ctx.db, "user-a", created.id)).toBeUndefined();
  });

  it("他ユーザーのタスクは削除できず false（残る）", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "A のタスク" });

    const ok = await deleteTask(ctx.db, "user-b", created.id);

    expect(ok).toBe(false);
    expect(await fetchTaskById(ctx.db, "user-a", created.id)).toBeDefined();
  });

  it("存在しない id は false", async () => {
    const ok = await deleteTask(ctx.db, "user-a", "missing-id");
    expect(ok).toBe(false);
  });
});

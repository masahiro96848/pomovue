import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { fetchTimeEntriesByUser } from "../queries";

import { createTimeEntry } from "./create-time-entry";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../types";

const baseInput = (
  taskId: string,
  overrides: Partial<CreateTimeEntryInput> = {},
): CreateTimeEntryInput => ({
  taskId,
  startedAt: "2026-06-01T10:00:00.000Z",
  endedAt: "2026-06-01T10:25:00.000Z",
  durationMinutes: 25,
  sessionType: "pomodoro",
  ...overrides,
});

describe("createTimeEntry", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクに対し作成でき created: true を返す", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const { entry, created } = await createTimeEntry(ctx.db, "user-a", baseInput(task.id));

    expect(created).toBe(true);
    expect(entry.userId).toBe("user-a");
    expect(entry.taskId).toBe(task.id);
    expect(entry.durationMinutes).toBe(25);
    expect(entry.completed).toBe(true); // 既定値
  });

  it("同一 (userId, taskId, startedAt) の再送は冪等で既存を返す（created: false）", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const first = await createTimeEntry(ctx.db, "user-a", baseInput(task.id));
    const second = await createTimeEntry(
      ctx.db,
      "user-a",
      baseInput(task.id, { durationMinutes: 50 }),
    );

    expect(second.created).toBe(false);
    expect(second.entry.id).toBe(first.entry.id);
    expect(second.entry.durationMinutes).toBe(25); // 既存値が維持される

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a");
    expect(rows).toHaveLength(1);
  });

  it("startedAt が異なれば別エントリとして作成される", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id));
    await createTimeEntry(
      ctx.db,
      "user-a",
      baseInput(task.id, {
        startedAt: "2026-06-01T11:00:00.000Z",
        endedAt: "2026-06-01T11:25:00.000Z",
      }),
    );

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a");
    expect(rows).toHaveLength(2);
  });

  it("他ユーザーのタスクを指定すると 404", async () => {
    const task = await createTask(ctx.db, "user-b", { title: "B のタスク" });
    await expect(createTimeEntry(ctx.db, "user-a", baseInput(task.id))).rejects.toMatchObject({
      code: "not_found",
    });
  });
});

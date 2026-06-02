import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../mutations";

import { fetchTimeEntriesByUser } from "./fetch-time-entries";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../types";

const baseInput = (
  taskId: string,
  startedAt: string,
  overrides: Partial<CreateTimeEntryInput> = {},
): CreateTimeEntryInput => ({
  taskId,
  startedAt,
  endedAt: new Date(new Date(startedAt).getTime() + 25 * 60_000).toISOString(),
  durationMinutes: 25,
  sessionType: "pomodoro",
  ...overrides,
});

describe("fetchTimeEntriesByUser", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のエントリだけを返す", async () => {
    const taskA = await createTask(ctx.db, "user-a", { title: "A" });
    const taskB = await createTask(ctx.db, "user-b", { title: "B" });
    await createTimeEntry(ctx.db, "user-a", baseInput(taskA.id, "2026-06-01T10:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-b", baseInput(taskB.id, "2026-06-01T11:00:00.000Z"));

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.taskId).toBe(taskA.id);
  });

  it("startedAt の降順で返す", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T10:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T12:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T11:00:00.000Z"));

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a");
    expect(rows.map((r) => r.startedAt.toISOString())).toEqual([
      "2026-06-01T12:00:00.000Z",
      "2026-06-01T11:00:00.000Z",
      "2026-06-01T10:00:00.000Z",
    ]);
  });

  it("taskId で絞り込む", async () => {
    const task1 = await createTask(ctx.db, "user-a", { title: "T1" });
    const task2 = await createTask(ctx.db, "user-a", { title: "T2" });
    await createTimeEntry(ctx.db, "user-a", baseInput(task1.id, "2026-06-01T10:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-a", baseInput(task2.id, "2026-06-01T11:00:00.000Z"));

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a", { taskId: task1.id });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.taskId).toBe(task1.id);
  });

  it("sessionType で絞り込む", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T10:00:00.000Z"));
    await createTimeEntry(
      ctx.db,
      "user-a",
      baseInput(task.id, "2026-06-01T11:00:00.000Z", { sessionType: "manual" }),
    );

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a", { sessionType: "manual" });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.sessionType).toBe("manual");
  });

  it("completed で絞り込む", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T10:00:00.000Z"));
    await createTimeEntry(
      ctx.db,
      "user-a",
      baseInput(task.id, "2026-06-01T11:00:00.000Z", { completed: false }),
    );

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a", { completed: false });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.completed).toBe(false);
  });

  it("from / to で期間を絞り込む（startedAt 基準）", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T08:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T10:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-a", baseInput(task.id, "2026-06-01T12:00:00.000Z"));

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a", {
      from: "2026-06-01T09:00:00.000Z",
      to: "2026-06-01T11:00:00.000Z",
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.startedAt.toISOString()).toBe("2026-06-01T10:00:00.000Z");
  });
});

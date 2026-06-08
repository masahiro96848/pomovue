import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchCompletedTotals } from "./fetch-completed-totals";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../../time-entries/types";

const entry = (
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

describe("fetchCompletedTotals", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    await ctx.seedUser("user-2");
  });

  it("エントリが無いとき件数・合計は 0", async () => {
    const result = await fetchCompletedTotals(ctx.db, "user-1");
    expect(result).toEqual({ totalPomodoros: 0, totalMinutes: 0 });
  });

  it("完了ポモドーロのみ件数・分を集計する（中断・manual・他ユーザーは除外）", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    const taskB = await createTask(ctx.db, "user-2", { title: "B" });
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-19T01:00:00.000Z"));
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-20T01:00:00.000Z", { completed: false }),
    );
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-21T01:00:00.000Z", { sessionType: "manual" }),
    );
    await createTimeEntry(ctx.db, "user-2", entry(taskB.id, "2026-05-22T01:00:00.000Z"));

    const result = await fetchCompletedTotals(ctx.db, "user-1");
    expect(result).toEqual({ totalPomodoros: 2, totalMinutes: 50 });
  });
});

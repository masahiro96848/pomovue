import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchMonthlySummary } from "./fetch-monthly-summary";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../../time-entries/types";

// JST 2026-04-01 00:00 を UTC 表現で（集計開始月）。
const FROM_MONTH = new Date("2026-03-31T15:00:00.000Z");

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

describe("fetchMonthlySummary", () => {
  let ctx: TestDb;
  let taskId: string;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    taskId = task.id;
    // 5月: 完了 2 件（05-04, 05-05）+ 中断 1 件（05-06）→ pomodoroCount=2, totalMinutes=75, activeDays=3
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-04T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-05T01:00:00.000Z"));
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(taskId, "2026-05-06T01:00:00.000Z", { completed: false }),
    );
    // 4月: 完了 1 件（04-10）→ pomodoroCount=1, totalMinutes=25, activeDays=1
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-04-10T01:00:00.000Z"));
  });

  it("JST 月別に集計し新しい順で返す（pomodoroCount は完了のみ、totalMinutes/activeDays は完了+中断）", async () => {
    const result = await fetchMonthlySummary(ctx.db, "user-1", FROM_MONTH, 6);
    expect(result).toEqual([
      { month: "2026-05", pomodoroCount: 2, totalMinutes: 75, activeDays: 3, avgPerDay: 0.7 },
      { month: "2026-04", pomodoroCount: 1, totalMinutes: 25, activeDays: 1, avgPerDay: 1 },
    ]);
  });

  it("limit で新しい月から件数を絞る", async () => {
    const result = await fetchMonthlySummary(ctx.db, "user-1", FROM_MONTH, 1);
    expect(result).toHaveLength(1);
    expect(result[0]!.month).toBe("2026-05");
  });

  it("エントリが無いとき空配列を返す", async () => {
    await ctx.seedUser("user-2");
    expect(await fetchMonthlySummary(ctx.db, "user-2", FROM_MONTH, 6)).toEqual([]);
  });
});

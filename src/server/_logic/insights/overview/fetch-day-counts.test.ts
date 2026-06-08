import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchDayCounts } from "./fetch-day-counts";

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

describe("fetchDayCounts", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("エントリが無いとき空配列を返す", async () => {
    expect(await fetchDayCounts(ctx.db, "user-1")).toEqual([]);
  });

  it("JST 日別に完了ポモドーロを集計し日付昇順で返す（中断は除外）", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    // UTC 16:00 / 20:00 → JST 翌 01:00 / 05:00 = "2026-05-29"
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-28T16:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-28T20:00:00.000Z"));
    // UTC 13:00 → JST 22:00 = "2026-05-28"
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-28T13:00:00.000Z"));
    // 中断は除外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-29T13:00:00.000Z", { completed: false }),
    );

    const result = await fetchDayCounts(ctx.db, "user-1");
    expect(result).toEqual([
      { day: "2026-05-28", count: 1 },
      { day: "2026-05-29", count: 2 },
    ]);
  });
});

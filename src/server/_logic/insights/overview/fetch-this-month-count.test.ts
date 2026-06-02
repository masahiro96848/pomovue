import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchThisMonthCount } from "./fetch-this-month-count";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../../time-entries/types";

// JST 2026-05-01 00:00 を UTC 表現で（月初）。
const MONTH_START = new Date("2026-04-30T15:00:00.000Z");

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

describe("fetchThisMonthCount", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("エントリが無いとき 0", async () => {
    expect(await fetchThisMonthCount(ctx.db, "user-1", MONTH_START)).toBe(0);
  });

  it("月初以降の完了ポモドーロのみカウントする（月初前・中断・manual は除外）", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    // 月内・完了 → カウント
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-02T01:00:00.000Z"));
    // 月初前 → 除外
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-04-20T01:00:00.000Z"));
    // 月内・中断 → 除外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-03T01:00:00.000Z", { completed: false }),
    );
    // 月内・manual → 除外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-04T01:00:00.000Z", { sessionType: "manual" }),
    );

    expect(await fetchThisMonthCount(ctx.db, "user-1", MONTH_START)).toBe(1);
  });
});

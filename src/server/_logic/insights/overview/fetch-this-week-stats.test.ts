import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchThisWeekStats } from "./fetch-this-week-stats";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../../time-entries/types";

// JST 2026-05-18(月) 00:00 〜 2026-05-25(月) 00:00 を UTC 表現で。
const WEEK_START = new Date("2026-05-17T15:00:00.000Z");
const WEEK_END = new Date("2026-05-24T15:00:00.000Z");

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

describe("fetchThisWeekStats", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("エントリが無いとき全て 0", async () => {
    const result = await fetchThisWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({ completedCount: 0, totalMinutes: 0, activeDays: 0 });
  });

  it("completed=完了のみ / totalMinutes・activeDays=完了+中断 を集計する", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    // 完了 2 件（同じ JST 日 "2026-05-18"）
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-18T03:00:00.000Z"));
    // 中断 1 件（JST 日 "2026-05-19"、合計分・活動日には含む）
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-19T01:00:00.000Z", { completed: false }),
    );
    // 週外（weekEnd 以降）→ 除外
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-25T01:00:00.000Z"));

    const result = await fetchThisWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({ completedCount: 2, totalMinutes: 75, activeDays: 2 });
  });
});

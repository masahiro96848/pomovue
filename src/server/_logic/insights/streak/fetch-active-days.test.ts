import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchActiveDays } from "./fetch-active-days";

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

describe("fetchActiveDays", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("エントリが無いとき空配列を返す", async () => {
    expect(await fetchActiveDays(ctx.db, "user-1", 365)).toEqual([]);
  });

  it("完了ポモドーロの JST 活動日を重複なし降順で返す（中断は除外）", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    // UTC 16:00 / 20:00 → JST "2026-05-29"（重複）
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-28T16:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-28T20:00:00.000Z"));
    // UTC 01:00 → JST "2026-05-27"
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-27T01:00:00.000Z"));
    // 中断は除外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-26T01:00:00.000Z", { completed: false }),
    );

    expect(await fetchActiveDays(ctx.db, "user-1", 365)).toEqual(["2026-05-29", "2026-05-27"]);
  });

  it("limit で新しい日から件数を絞る", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-29T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-28T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-27T01:00:00.000Z"));

    expect(await fetchActiveDays(ctx.db, "user-1", 1)).toEqual(["2026-05-29"]);
  });
});

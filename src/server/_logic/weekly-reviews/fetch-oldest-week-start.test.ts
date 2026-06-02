import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../tasks/mutations";
import { createTimeEntry } from "../time-entries/mutations";

import { fetchOldestWeekStart } from "./fetch-oldest-week-start";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../time-entries/types";

const entry = (
  taskId: string,
  startedAt: string,
  overrides: Partial<CreateTimeEntryInput> = {},
): CreateTimeEntryInput => {
  const durationMinutes = overrides.durationMinutes ?? 25;
  return {
    taskId,
    startedAt,
    endedAt: new Date(new Date(startedAt).getTime() + durationMinutes * 60_000).toISOString(),
    durationMinutes,
    sessionType: "pomodoro",
    ...overrides,
  };
};

describe("fetchOldestWeekStart", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("最古エントリの startedAt から週開始日（日曜 UTC）を返す", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "T" });
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-24T10:00:00.000Z"));
    // 2026-05-21（木）が最古 → 属する週の日曜は 2026-05-17
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-21T15:30:00.000Z"));

    const result = await fetchOldestWeekStart(ctx.db, "user-1");
    expect(result?.toISOString()).toBe("2026-05-17T00:00:00.000Z");
  });

  it("エントリが無いとき null", async () => {
    const result = await fetchOldestWeekStart(ctx.db, "user-1");
    expect(result).toBeNull();
  });

  it("manual セッションは無視し pomodoro の最古だけを見る", async () => {
    const task = await createTask(ctx.db, "user-1", { title: "T" });
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-10T10:00:00.000Z", { sessionType: "manual" }),
    );
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-21T10:00:00.000Z"));

    const result = await fetchOldestWeekStart(ctx.db, "user-1");
    expect(result?.toISOString()).toBe("2026-05-17T00:00:00.000Z");
  });
});

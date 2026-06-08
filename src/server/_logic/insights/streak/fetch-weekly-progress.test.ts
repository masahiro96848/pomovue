import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { user } from "@external/auth/schema";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchWeeklyProgress } from "./fetch-weekly-progress";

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

const setGoal = (ctx: TestDb, userId: string, goal: number): Promise<unknown> =>
  ctx.db.update(user).set({ weeklyPomodoroGoal: goal }).where(eq(user.id, userId));

describe("fetchWeeklyProgress", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("週間目標が未設定（null）なら null を返す", async () => {
    const result = await fetchWeeklyProgress(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toBeNull();
  });

  it("週間目標が設定済なら週内の完了数と目標を返す（中断・週外は除外）", async () => {
    await setGoal(ctx, "user-1", 6);
    const task = await createTask(ctx.db, "user-1", { title: "A" });
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-19T01:00:00.000Z"));
    // 中断は除外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(task.id, "2026-05-20T01:00:00.000Z", { completed: false }),
    );
    // 週外（weekEnd 以降）は除外
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-25T01:00:00.000Z"));

    const result = await fetchWeeklyProgress(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({ completed: 2, goal: 6 });
  });

  it("完了数が 0 でも目標があれば返す（達成率 0% のケース）", async () => {
    await setGoal(ctx, "user-1", 10);
    const result = await fetchWeeklyProgress(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({ completed: 0, goal: 10 });
  });
});

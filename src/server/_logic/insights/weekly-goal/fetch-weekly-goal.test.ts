import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { user } from "@external/auth/schema";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../../goals/mutations";
import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchWeeklyGoal } from "./fetch-weekly-goal";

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

describe("fetchWeeklyGoal", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("週間目標が未設定（null）でも集計を返す", async () => {
    const result = await fetchWeeklyGoal(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({ weeklyPomodoroGoal: null, completedPomodoros: 0, byGoal: [] });
  });

  it("ゴール別に完了数を集計する（件数降順・中断と週外は除外）", async () => {
    await setGoal(ctx, "user-1", 20);
    const workGoal = await createGoal(ctx.db, "user-1", { name: "仕事", color: "#f00" });
    const studyGoal = await createGoal(ctx.db, "user-1", { name: "学習", color: "#0f0" });
    const workTask = await createTask(ctx.db, "user-1", { title: "W", goalId: workGoal.id });
    const studyTask = await createTask(ctx.db, "user-1", { title: "S", goalId: studyGoal.id });

    // 仕事: 完了 3
    await createTimeEntry(ctx.db, "user-1", entry(workTask.id, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(workTask.id, "2026-05-18T02:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(workTask.id, "2026-05-19T01:00:00.000Z"));
    // 学習: 完了 1
    await createTimeEntry(ctx.db, "user-1", entry(studyTask.id, "2026-05-19T03:00:00.000Z"));
    // 中断は除外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(workTask.id, "2026-05-20T01:00:00.000Z", { completed: false }),
    );
    // 週外（weekEnd 以降）は除外
    await createTimeEntry(ctx.db, "user-1", entry(studyTask.id, "2026-05-25T01:00:00.000Z"));

    const result = await fetchWeeklyGoal(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(result.weeklyPomodoroGoal).toBe(20);
    expect(result.completedPomodoros).toBe(4);
    expect(result.byGoal).toEqual([
      { goalId: workGoal.id, goalName: "仕事", goalColor: "#f00", donePomodoros: 3 },
      { goalId: studyGoal.id, goalName: "学習", goalColor: "#0f0", donePomodoros: 1 },
    ]);
  });

  it("ゴール未設定のタスクは未分類として集計する", async () => {
    await setGoal(ctx, "user-1", 10);
    const task = await createTask(ctx.db, "user-1", { title: "no-goal" });
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(task.id, "2026-05-18T02:00:00.000Z"));

    const result = await fetchWeeklyGoal(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(result.completedPomodoros).toBe(2);
    expect(result.byGoal).toEqual([
      { goalId: null, goalName: "未分類", goalColor: null, donePomodoros: 2 },
    ]);
  });

  it("他ユーザーの完了は集計に含めない", async () => {
    await ctx.seedUser("user-2");
    await setGoal(ctx, "user-1", 5);
    const otherTask = await createTask(ctx.db, "user-2", { title: "other" });
    await createTimeEntry(ctx.db, "user-2", entry(otherTask.id, "2026-05-18T01:00:00.000Z"));

    const result = await fetchWeeklyGoal(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(result.completedPomodoros).toBe(0);
    expect(result.byGoal).toEqual([]);
  });
});

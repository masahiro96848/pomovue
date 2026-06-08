import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../goals/mutations";
import { createTask } from "../tasks/mutations";
import { createTimeEntry } from "../time-entries/mutations";

import { aggregateWeekStats } from "./aggregate-week-stats";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../time-entries/types";

const WEEK_START = new Date("2026-05-17T00:00:00.000Z");
const WEEK_END = new Date("2026-05-23T23:59:59.999Z");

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

// WEEK_START は 2026-05-17（日）。曜日（UTC）と JST 時刻帯を意図して並べたデータセット。
// 完了ポモドーロ:
//   1. Mon 05-18 01:00Z (JST 10:00 morning) 英語 high
//   2. Mon 05-18 05:00Z (JST 14:00 afternoon) 英語 high
//   3. Tue 05-19 05:00Z (JST 14:00 afternoon) 英語 medium
//   4. Wed 05-20 10:00Z (JST 19:00 evening) 数学 low
//   5. Fri 05-22 01:00Z (JST 10:00 morning) 未分類 focus なし
// 中断ポモドーロ:
//   6. Mon 05-18 03:00Z external
//   7. Wed 05-20 06:00Z 理由なし → other
const seedWeek = async (ctx: TestDb): Promise<void> => {
  const goalEng = await createGoal(ctx.db, "user-1", { name: "英語", color: "#f97316" });
  const goalMath = await createGoal(ctx.db, "user-1", { name: "数学", color: "#3b82f6" });
  const taskEng = await createTask(ctx.db, "user-1", { title: "英語", goalId: goalEng.id });
  const taskMath = await createTask(ctx.db, "user-1", { title: "数学", goalId: goalMath.id });
  const taskNone = await createTask(ctx.db, "user-1", { title: "未分類" });

  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskEng.id, "2026-05-18T01:00:00.000Z", { focusLevel: "high" }),
  );
  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskEng.id, "2026-05-18T05:00:00.000Z", { focusLevel: "high" }),
  );
  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskEng.id, "2026-05-19T05:00:00.000Z", { focusLevel: "medium" }),
  );
  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskMath.id, "2026-05-20T10:00:00.000Z", { focusLevel: "low" }),
  );
  await createTimeEntry(ctx.db, "user-1", entry(taskNone.id, "2026-05-22T01:00:00.000Z"));
  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskEng.id, "2026-05-18T03:00:00.000Z", {
      completed: false,
      interruptionReason: "external",
    }),
  );
  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskMath.id, "2026-05-20T06:00:00.000Z", { completed: false }),
  );
};

describe("aggregateWeekStats", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    await ctx.seedUser("user-2");
    await seedWeek(ctx);
  });

  it("曜日別カウントが日〜土の固定順で返される（完了のみ）", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.byDayOfWeek).toHaveLength(7);
    expect(result.byDayOfWeek.map((d) => d.count)).toEqual([0, 2, 1, 1, 0, 1, 0]);
    expect(result.byDayOfWeek.map((d) => d.day)).toEqual([
      "日",
      "月",
      "火",
      "水",
      "木",
      "金",
      "土",
    ]);
  });

  it("ゴール別が件数降順で返り、未分類は goalName='未分類'", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.byGoal).toHaveLength(3);
    expect(result.byGoal[0]).toEqual({
      goalName: "英語",
      goalColor: "#f97316",
      pomodoroCount: 3,
      totalMinutes: 75,
    });
    expect(result.byGoal).toEqual(
      expect.arrayContaining([
        { goalName: "数学", goalColor: "#3b82f6", pomodoroCount: 1, totalMinutes: 25 },
        { goalName: "未分類", goalColor: null, pomodoroCount: 1, totalMinutes: 25 },
      ]),
    );
  });

  it("集中度が high/medium/low の固定順で percentage 込み", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.byFocusLevel).toEqual([
      { level: "high", count: 2, percentage: 50 },
      { level: "medium", count: 1, percentage: 25 },
      { level: "low", count: 1, percentage: 25 },
    ]);
  });

  it("中断統計が completedCount/interruptedCount/rate/byReason を含む", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.interruptionStats.completedCount).toBe(5);
    expect(result.interruptionStats.interruptedCount).toBe(2);
    expect(result.interruptionStats.interruptionRate).toBe(29); // 2/7 = 28.57 → 29
    expect(result.interruptionStats.byReason).toHaveLength(2);
    expect(result.interruptionStats.byReason).toEqual(
      expect.arrayContaining([
        { reason: "external", count: 1 },
        { reason: "other", count: 1 },
      ]),
    );
  });

  it("時間帯別が 4 スロット固定順で percentage 込み（JST 換算）", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.byTimeOfDay).toEqual([
      { slot: "morning", count: 2, percentage: 40 },
      { slot: "afternoon", count: 2, percentage: 40 },
      { slot: "evening", count: 1, percentage: 20 },
      { slot: "night", count: 0, percentage: 0 },
    ]);
  });

  it("maxStreak は連続稼働日の最大値（月火水 → 3）", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.maxStreak).toBe(3);
  });

  it("summary を含む", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.summary).toEqual({
      pomodoroCount: 5,
      totalMinutes: 125,
      activeDays: 4,
      avgPomodorosPerDay: 1.3, // 5/4 = 1.25 → 1.3
      avgMinutesPerDay: 31, // 125/4 = 31.25 → 31
    });
  });

  it("データが無いユーザーは percentage / maxStreak がすべて 0", async () => {
    const result = await aggregateWeekStats(ctx.db, "user-2", WEEK_START, WEEK_END);
    expect(result.byFocusLevel.every((f) => f.percentage === 0)).toBe(true);
    expect(result.byTimeOfDay.every((t) => t.percentage === 0)).toBe(true);
    expect(result.byGoal).toEqual([]);
    expect(result.interruptionStats.interruptionRate).toBe(0);
    expect(result.maxStreak).toBe(0);
    expect(result.summary.pomodoroCount).toBe(0);
  });
});

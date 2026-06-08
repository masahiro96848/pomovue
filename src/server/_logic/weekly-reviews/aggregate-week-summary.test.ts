import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../tasks/mutations";
import { createTimeEntry } from "../time-entries/mutations";

import { aggregateWeekSummary } from "./aggregate-week-summary";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../time-entries/types";

const WEEK_START = new Date("2026-05-17T00:00:00.000Z");
const WEEK_END = new Date("2026-05-23T23:59:59.999Z");

const entry = (
  taskId: string,
  startedAt: string,
  overrides: Partial<CreateTimeEntryInput> = {},
): CreateTimeEntryInput => {
  const durationMinutes = overrides.durationMinutes ?? 50;
  return {
    taskId,
    startedAt,
    endedAt: new Date(new Date(startedAt).getTime() + durationMinutes * 60_000).toISOString(),
    durationMinutes,
    sessionType: "pomodoro",
    ...overrides,
  };
};

describe("aggregateWeekSummary", () => {
  let ctx: TestDb;
  let taskId: string;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    const task = await createTask(ctx.db, "user-1", { title: "T" });
    taskId = task.id;
  });

  it("完了ポモドーロを集計する（日数 / 合計 / 平均）", async () => {
    // 4 日（月火水木）に 6 件、各 50 分 → 合計 300 分
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-18T03:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-19T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-20T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-21T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-21T03:00:00.000Z"));

    const result = await aggregateWeekSummary(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({
      pomodoroCount: 6,
      totalMinutes: 300,
      activeDays: 4,
      avgPomodorosPerDay: 1.5,
      avgMinutesPerDay: 75,
    });
  });

  it("manual / 中断 / 期間外 は対象に含めない", async () => {
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(taskId, "2026-05-18T02:00:00.000Z", { sessionType: "manual" }),
    );
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(taskId, "2026-05-18T03:00:00.000Z", { completed: false }),
    );
    // 期間外（前週）
    await createTimeEntry(ctx.db, "user-1", entry(taskId, "2026-05-10T01:00:00.000Z"));

    const result = await aggregateWeekSummary(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.pomodoroCount).toBe(1);
    expect(result.totalMinutes).toBe(50);
  });

  it("エントリが無いとき avg 系は 0（ゼロ除算ガード）", async () => {
    const result = await aggregateWeekSummary(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result).toEqual({
      pomodoroCount: 0,
      totalMinutes: 0,
      activeDays: 0,
      avgPomodorosPerDay: 0,
      avgMinutesPerDay: 0,
    });
  });

  it("avgPomodorosPerDay は小数第 1 位までに丸める", async () => {
    // 3 日に 10 件 → 10 / 3 = 3.33... → 3.3
    for (const d of ["2026-05-18", "2026-05-19", "2026-05-20"]) {
      const perDay = d === "2026-05-18" ? 4 : 3;
      for (let i = 0; i < perDay; i++) {
        await createTimeEntry(
          ctx.db,
          "user-1",
          entry(taskId, `${d}T0${i}:00:00.000Z`, { durationMinutes: 25 }),
        );
      }
    }

    const result = await aggregateWeekSummary(ctx.db, "user-1", WEEK_START, WEEK_END);
    expect(result.pomodoroCount).toBe(10);
    expect(result.activeDays).toBe(3);
    expect(result.avgPomodorosPerDay).toBe(3.3);
  });
});

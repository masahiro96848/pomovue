import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../goals/mutations";
import { createTask } from "../tasks/mutations";
import { createTimeEntry } from "../time-entries/mutations";

import { aggregatePlanSummary } from "./aggregate-plan-summary";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../time-entries/types";

// 対象週: 2026-05-17（日）〜 2026-05-23（土）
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

describe("aggregatePlanSummary", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    await ctx.seedUser("user-2");
  });

  it("見積つき計画タスクの見積合計・週内消化・ゴール別を集計する", async () => {
    const goalEng = await createGoal(ctx.db, "user-1", { name: "英語", color: "#f97316" });
    // 英語: 見積3 → 週内に2消化
    const taskA = await createTask(ctx.db, "user-1", {
      title: "A",
      goalId: goalEng.id,
      scheduledDate: "2026-05-18",
      estimatedPomodoros: 3,
    });
    // 未分類: 見積2 → 消化0
    await createTask(ctx.db, "user-1", {
      title: "B",
      scheduledDate: "2026-05-19",
      estimatedPomodoros: 2,
    });
    // 見積なし → 全集計の対象外
    const taskNoEst = await createTask(ctx.db, "user-1", {
      title: "C",
      scheduledDate: "2026-05-19",
    });

    await createTimeEntry(ctx.db, "user-1", entry(taskA.id, "2026-05-18T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(taskA.id, "2026-05-19T01:00:00.000Z"));
    // 週外の実行 → 消化に数えない
    await createTimeEntry(ctx.db, "user-1", entry(taskA.id, "2026-05-25T01:00:00.000Z"));
    // 中断 → 数えない
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(taskA.id, "2026-05-18T03:00:00.000Z", { completed: false }),
    );
    // 見積なしタスクの実行 → 対象外
    await createTimeEntry(ctx.db, "user-1", entry(taskNoEst.id, "2026-05-18T05:00:00.000Z"));

    const summary = await aggregatePlanSummary(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(summary.plannedPomodoros).toBe(5); // 3 + 2
    expect(summary.plannedDonePomodoros).toBe(2);
    expect(summary.byGoal).toEqual([
      { goalName: "英語", goalColor: "#f97316", plannedPomodoros: 3, donePomodoros: 2 },
      { goalName: "未分類", goalColor: null, plannedPomodoros: 2, donePomodoros: 0 },
    ]);
  });

  it("見積り精度: 精度 = 100 − 平均乖離率、偏り = (Σ実績 − Σ見積) ÷ Σ見積", async () => {
    // task1: 見積2 実績3（乖離 50%）/ task2: 見積4 実績2（乖離 50%）
    const task1 = await createTask(ctx.db, "user-1", {
      title: "t1",
      scheduledDate: "2026-05-18",
      estimatedPomodoros: 2,
    });
    const task2 = await createTask(ctx.db, "user-1", {
      title: "t2",
      scheduledDate: "2026-05-19",
      estimatedPomodoros: 4,
    });
    for (const startedAt of [
      "2026-05-18T01:00:00.000Z",
      "2026-05-18T02:00:00.000Z",
      "2026-05-18T03:00:00.000Z",
    ]) {
      await createTimeEntry(ctx.db, "user-1", entry(task1.id, startedAt));
    }
    for (const startedAt of ["2026-05-19T01:00:00.000Z", "2026-05-19T02:00:00.000Z"]) {
      await createTimeEntry(ctx.db, "user-1", entry(task2.id, startedAt));
    }

    const summary = await aggregatePlanSummary(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(summary.estimateAccuracy).toEqual({
      accuracyScore: 50, // 100 − avg(0.5, 0.5) × 100
      biasPercent: -17, // (5 − 6) ÷ 6 = −16.7 → −17
    });
  });

  it("見積つき計画タスクがない週は estimateAccuracy = null・byGoal 空", async () => {
    await createTask(ctx.db, "user-1", { title: "見積なし", scheduledDate: "2026-05-18" });

    const summary = await aggregatePlanSummary(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(summary.plannedPomodoros).toBe(0);
    expect(summary.plannedDonePomodoros).toBe(0);
    expect(summary.estimateAccuracy).toBeNull();
    expect(summary.byGoal).toEqual([]);
  });

  it("他ユーザーの計画は混ざらない", async () => {
    await createTask(ctx.db, "user-2", {
      title: "他人",
      scheduledDate: "2026-05-18",
      estimatedPomodoros: 9,
    });

    const summary = await aggregatePlanSummary(ctx.db, "user-1", WEEK_START, WEEK_END);

    expect(summary.plannedPomodoros).toBe(0);
    expect(summary.byGoal).toEqual([]);
  });
});

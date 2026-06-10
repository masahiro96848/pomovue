import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../../goals/mutations";
import { createTask } from "../../tasks/mutations";
import { createTimeEntry } from "../../time-entries/mutations";

import { fetchWeeklyReport } from "./fetch-weekly-report";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../../time-entries/types";

// 週バケット（日曜始まり UTC）: week1 = 2026-05-17〜05-23 / week2 = 2026-05-24〜05-30
const NOW = new Date("2026-05-30T00:00:00.000Z");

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

const seed = async (ctx: TestDb): Promise<{ goalId: string }> => {
  const goalEng = await createGoal(ctx.db, "user-1", { name: "英語", color: "#f97316" });
  const taskEng = await createTask(ctx.db, "user-1", {
    title: "英語タスク",
    goalId: goalEng.id,
    estimatedPomodoros: 10,
  });
  await createTask(ctx.db, "user-1", {
    title: "week1 計画",
    goalId: goalEng.id,
    scheduledDate: "2026-05-18",
    estimatedPomodoros: 3,
  });
  await createTask(ctx.db, "user-1", {
    title: "week2 計画",
    goalId: goalEng.id,
    scheduledDate: "2026-05-25",
    estimatedPomodoros: 2,
  });
  await createTask(ctx.db, "user-1", {
    title: "見積なし計画（予定消化率の対象外）",
    scheduledDate: "2026-05-18",
  });

  // week1 完了 2 / 中断 1、week2 完了 1、ペース窓外（4/1）完了 1
  await createTimeEntry(ctx.db, "user-1", entry(taskEng.id, "2026-05-18T01:00:00.000Z"));
  await createTimeEntry(ctx.db, "user-1", entry(taskEng.id, "2026-05-19T05:00:00.000Z"));
  await createTimeEntry(
    ctx.db,
    "user-1",
    entry(taskEng.id, "2026-05-18T03:00:00.000Z", { completed: false }),
  );
  await createTimeEntry(ctx.db, "user-1", entry(taskEng.id, "2026-05-25T01:00:00.000Z"));
  await createTimeEntry(ctx.db, "user-1", entry(taskEng.id, "2026-04-01T01:00:00.000Z"));

  // 他ユーザーのデータは混ざらない
  const goalOther = await createGoal(ctx.db, "user-2", { name: "他人" });
  const taskOther = await createTask(ctx.db, "user-2", {
    title: "他人のタスク",
    goalId: goalOther.id,
    scheduledDate: "2026-05-18",
    estimatedPomodoros: 9,
  });
  await createTimeEntry(ctx.db, "user-2", entry(taskOther.id, "2026-05-18T02:00:00.000Z"));

  return { goalId: goalEng.id };
};

describe("fetchWeeklyReport", () => {
  let ctx: TestDb;
  let goalId: string;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    await ctx.seedUser("user-2");
    ({ goalId } = await seed(ctx));
  });

  it("from..to を覆う週バケットを古い順に返す", async () => {
    const report = await fetchWeeklyReport(
      ctx.db,
      "user-1",
      { from: new Date("2026-05-18T00:00:00.000Z"), to: new Date("2026-05-26T00:00:00.000Z") },
      NOW,
    );

    expect(report.weeks.map((week) => week.weekStartDate)).toEqual(["2026-05-17", "2026-05-24"]);
    expect(report.weeks.map((week) => week.weekEndDate)).toEqual(["2026-05-23", "2026-05-30"]);
    expect(report.weeks.map((week) => week.summary.pomodoroCount)).toEqual([2, 1]);
  });

  it("plannedPomodoros は週ごとの見積合計（見積なしタスクは対象外）", async () => {
    const report = await fetchWeeklyReport(
      ctx.db,
      "user-1",
      { from: new Date("2026-05-18T00:00:00.000Z"), to: new Date("2026-05-26T00:00:00.000Z") },
      NOW,
    );

    expect(report.weeks.map((week) => week.plannedPomodoros)).toEqual([3, 2]);
  });

  it("plannedDonePomodoros は計画タスクを計画週内に実行した完了ポモのみ数える", async () => {
    // week1 計画タスク（05-18・見積3）を week1 内に 2 回、week2 に 1 回実行
    const planned = await createTask(ctx.db, "user-1", {
      title: "計画消化テスト",
      scheduledDate: "2026-05-19",
      estimatedPomodoros: 4,
    });
    await createTimeEntry(ctx.db, "user-1", entry(planned.id, "2026-05-19T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(planned.id, "2026-05-20T01:00:00.000Z"));
    await createTimeEntry(ctx.db, "user-1", entry(planned.id, "2026-05-26T01:00:00.000Z")); // 翌週実行 → 対象外
    await createTimeEntry(
      ctx.db,
      "user-1",
      entry(planned.id, "2026-05-19T05:00:00.000Z", { completed: false }), // 中断 → 対象外
    );

    const report = await fetchWeeklyReport(
      ctx.db,
      "user-1",
      { from: new Date("2026-05-18T00:00:00.000Z"), to: new Date("2026-05-26T00:00:00.000Z") },
      NOW,
    );

    expect(report.weeks.map((week) => week.plannedDonePomodoros)).toEqual([2, 0]);
  });

  it("stats は週単位の集計（中断は pomodoroCount に含めず interruptionStats に出る）", async () => {
    const report = await fetchWeeklyReport(
      ctx.db,
      "user-1",
      { from: new Date("2026-05-18T00:00:00.000Z"), to: new Date("2026-05-18T00:00:00.000Z") },
      NOW,
    );

    expect(report.weeks).toHaveLength(1);
    const week = report.weeks[0]!;
    expect(week.stats.interruptionStats.completedCount).toBe(2);
    expect(week.stats.interruptionStats.interruptedCount).toBe(1);
  });

  it("データのない週もゼロ埋めバケットとして返す", async () => {
    const report = await fetchWeeklyReport(
      ctx.db,
      "user-1",
      { from: new Date("2026-05-10T00:00:00.000Z"), to: new Date("2026-05-18T00:00:00.000Z") },
      NOW,
    );

    expect(report.weeks.map((week) => week.weekStartDate)).toEqual(["2026-05-10", "2026-05-17"]);
    expect(report.weeks[0]!.summary.pomodoroCount).toBe(0);
    expect(report.weeks[0]!.plannedPomodoros).toBe(0);
  });

  it("goals はゴール別の累積投資と直近 4 週ペースを返す（他ユーザー除外）", async () => {
    const report = await fetchWeeklyReport(
      ctx.db,
      "user-1",
      { from: new Date("2026-05-18T00:00:00.000Z"), to: new Date("2026-05-26T00:00:00.000Z") },
      NOW,
    );

    expect(report.goals).toHaveLength(1);
    const investment = report.goals[0]!;
    expect(investment.goalId).toBe(goalId);
    expect(investment.estimatedTotalPomodoros).toBe(15); // 10 + 3 + 2
    expect(investment.donePomodoros).toBe(4); // 直近 3 + 窓外 1（中断は除外）
    expect(investment.recentWeeklyPace).toBe(0.8); // 直近 28 日で 3 完了 ÷ 4 週
  });
});

import { beforeEach, describe, expect, it } from "vitest";

import { tasks, timeEntries } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchTasksForCalendar } from "./fetch-tasks-for-calendar";

import type { TestDb } from "@/test/utils/create-test-db";

// 予定済みタスク（scheduledDate + scheduledStartTime をセット）を作る。
const scheduled = (title: string, date: string, status: "todo" | "done" = "todo") => ({
  userId: "user-a",
  title,
  status,
  scheduledDate: date,
  scheduledStartTime: new Date(`${date}T09:00:00.000Z`),
  scheduledEndTime: new Date(`${date}T09:30:00.000Z`),
});

// インボックスタスク（未スケジュール）を作る。
const inbox = (title: string, status: "todo" | "done" = "todo") => ({
  userId: "user-a",
  title,
  status,
});

describe("fetchTasksForCalendar", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("from..to に含まれる予定タスクを全ステータス返す（完了も残す）", async () => {
    await ctx.db
      .insert(tasks)
      .values([
        scheduled("範囲内 todo", "2026-06-09"),
        scheduled("範囲内 done", "2026-06-09", "done"),
      ]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");

    expect(result.map((t) => t.title).sort()).toEqual(["範囲内 done", "範囲内 todo"]);
  });

  it("範囲外の予定タスクは含めない（下限・上限は包含）", async () => {
    await ctx.db
      .insert(tasks)
      .values([
        scheduled("前日（範囲外）", "2026-06-08"),
        scheduled("下限", "2026-06-09"),
        scheduled("上限", "2026-06-11"),
        scheduled("翌日（範囲外）", "2026-06-12"),
      ]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-11");

    expect(result.map((t) => t.title).sort()).toEqual(["上限", "下限"]);
  });

  it("インボックス（未スケジュール）は todo のみ含め done は除外する", async () => {
    await ctx.db
      .insert(tasks)
      .values([inbox("インボックス todo"), inbox("インボックス done", "done")]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");

    expect(result.map((t) => t.title)).toEqual(["インボックス todo"]);
  });

  it("予定日あり・時刻なしのタスクは範囲外ならインボックス扱いしない（scheduledDate 基準）", async () => {
    await ctx.db.insert(tasks).values([
      // 予定日は範囲外・時刻なし → 旧定義（scheduledStartTime=null）ではインボックスに混入していたが除外する
      { userId: "user-a", title: "範囲外・時刻なし", status: "todo", scheduledDate: "2026-06-20" },
      inbox("真の未計画"),
    ]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");

    expect(result.map((t) => t.title)).toEqual(["真の未計画"]);
  });

  it("範囲内予定 + インボックス todo をまとめて返す", async () => {
    await ctx.db
      .insert(tasks)
      .values([
        scheduled("範囲内", "2026-06-09"),
        inbox("インボックス todo"),
        inbox("done", "done"),
      ]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");

    expect(result.map((t) => t.title).sort()).toEqual(["インボックス todo", "範囲内"]);
  });

  it("他ユーザーのタスクは返さない", async () => {
    await ctx.db
      .insert(tasks)
      .values([
        { ...scheduled("A の予定", "2026-06-09") },
        { userId: "user-b", title: "B の予定", scheduledDate: "2026-06-09" },
      ]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");

    expect(result.map((t) => t.title)).toEqual(["A の予定"]);
  });

  it("返却タスクにのみ統計を付ける（範囲外タスクの time_entries は読まない）", async () => {
    await ctx.db.insert(tasks).values([
      { id: "task-in", ...scheduled("範囲内", "2026-06-09") },
      { id: "task-out", ...scheduled("範囲外", "2026-06-01") },
    ]);
    await ctx.db.insert(timeEntries).values([
      {
        userId: "user-a",
        taskId: "task-in",
        startedAt: new Date("2026-06-09T09:00:00.000Z"),
        endedAt: new Date("2026-06-09T09:25:00.000Z"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
      {
        userId: "user-a",
        taskId: "task-out",
        startedAt: new Date("2026-06-01T09:00:00.000Z"),
        endedAt: new Date("2026-06-01T09:25:00.000Z"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
    ]);

    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("task-in");
    expect(result[0]?.pomodoroCount).toBe(1);
    expect(result[0]?.totalMinutes).toBe(25);
  });

  it("該当タスクが無ければ空配列", async () => {
    const result = await fetchTasksForCalendar(ctx.db, "user-a", "2026-06-09", "2026-06-09");
    expect(result).toEqual([]);
  });
});

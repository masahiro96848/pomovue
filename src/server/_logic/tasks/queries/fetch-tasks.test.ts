import { beforeEach, describe, expect, it } from "vitest";

import { goals, tasks, timeEntries } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchTasksByUser } from "./fetch-tasks";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchTasksByUser", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクだけを返す（他ユーザーは含めない）", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "A-1" },
      { userId: "user-a", title: "A-2" },
      { userId: "user-b", title: "B-1" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a");

    expect(result).toHaveLength(2);
    expect(result.every((t) => t.userId === "user-a")).toBe(true);
  });

  it("goalId 指定でそのゴールのタスクのみに絞り込む", async () => {
    await ctx.db.insert(goals).values([
      { id: "goal-1", userId: "user-a", name: "G1" },
      { id: "goal-2", userId: "user-a", name: "G2" },
    ]);
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "G1 のタスク", goalId: "goal-1" },
      { userId: "user-a", title: "G2 のタスク", goalId: "goal-2" },
      { userId: "user-a", title: "未紐付け" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", { goalId: "goal-1" });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("G1 のタスク");
  });

  it("status 指定でその status のみに絞り込む", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "未完了", status: "todo" },
      { userId: "user-a", title: "完了", status: "done" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", { status: "done" });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("完了");
  });

  it("overdueBefore 指定で予定日が基準日より前のタスクのみに絞り込む", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "昨日まで", scheduledDate: "2026-06-09" },
      { userId: "user-a", title: "当日（境界・除外）", scheduledDate: "2026-06-10" },
      { userId: "user-a", title: "明日", scheduledDate: "2026-06-11" },
      { userId: "user-a", title: "未スケジュール" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", { overdueBefore: "2026-06-10" });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("昨日まで");
  });

  it("scheduled=none 指定で scheduledDate 未設定のタスクのみに絞り込む", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "予定あり", scheduledDate: "2026-06-11" },
      { userId: "user-a", title: "未計画-1" },
      { userId: "user-a", title: "未計画-2" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", { scheduled: "none" });

    expect(result).toHaveLength(2);
    expect(result.every((t) => t.scheduledDate === null)).toBe(true);
  });

  it("status と overdueBefore を併用して予定日を過ぎた未完のみ返す", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "過ぎた未完", scheduledDate: "2026-06-08", status: "todo" },
      { userId: "user-a", title: "過ぎた完了", scheduledDate: "2026-06-08", status: "done" },
      { userId: "user-a", title: "未来の未完", scheduledDate: "2026-06-20", status: "todo" },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a", {
      status: "todo",
      overdueBefore: "2026-06-10",
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("過ぎた未完");
  });

  it("createdAt の降順で返す", async () => {
    await ctx.db.insert(tasks).values([
      { userId: "user-a", title: "古い", createdAt: new Date("2026-01-01") },
      { userId: "user-a", title: "新しい", createdAt: new Date("2026-06-01") },
      { userId: "user-a", title: "中間", createdAt: new Date("2026-03-01") },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a");

    expect(result.map((t) => t.title)).toEqual(["新しい", "中間", "古い"]);
  });

  it("pomodoroCount は完了ポモドーロのみ、totalMinutes は全 time_entries の合計", async () => {
    await ctx.db.insert(tasks).values([
      { id: "task-1", userId: "user-a", title: "集計対象" },
      { id: "task-2", userId: "user-a", title: "エントリなし" },
    ]);
    await ctx.db.insert(timeEntries).values([
      // 完了ポモドーロ ×2
      {
        userId: "user-a",
        taskId: "task-1",
        startedAt: new Date("2026-01-01T10:00:00"),
        endedAt: new Date("2026-01-01T10:25:00"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
      {
        userId: "user-a",
        taskId: "task-1",
        startedAt: new Date("2026-01-01T11:00:00"),
        endedAt: new Date("2026-01-01T11:25:00"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
      // 中断ポモドーロ（completed=false）→ カウント外だが totalMinutes には含める
      {
        userId: "user-a",
        taskId: "task-1",
        startedAt: new Date("2026-01-01T12:00:00"),
        endedAt: new Date("2026-01-01T12:10:00"),
        durationMinutes: 10,
        sessionType: "pomodoro",
        completed: false,
      },
      // 手動計測 → カウント外だが totalMinutes には含める
      {
        userId: "user-a",
        taskId: "task-1",
        startedAt: new Date("2026-01-01T13:00:00"),
        endedAt: new Date("2026-01-01T13:30:00"),
        durationMinutes: 30,
        sessionType: "manual",
        completed: true,
      },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a");
    const byId = new Map(result.map((t) => [t.id, t]));

    expect(byId.get("task-1")?.pomodoroCount).toBe(2);
    expect(byId.get("task-1")?.totalMinutes).toBe(90);
    expect(byId.get("task-2")?.pomodoroCount).toBe(0);
    expect(byId.get("task-2")?.totalMinutes).toBe(0);
  });

  it("他ユーザーの time_entries は集計に含めない", async () => {
    await ctx.db.insert(tasks).values([{ id: "task-1", userId: "user-a", title: "A のタスク" }]);
    await ctx.db.insert(timeEntries).values([
      {
        userId: "user-a",
        taskId: "task-1",
        startedAt: new Date("2026-01-01T10:00:00"),
        endedAt: new Date("2026-01-01T10:25:00"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
      // user-b が同じ task-1 に紐づくエントリ（userId フィルタで除外されるべき）
      {
        userId: "user-b",
        taskId: "task-1",
        startedAt: new Date("2026-01-01T11:00:00"),
        endedAt: new Date("2026-01-01T11:25:00"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
    ]);

    const result = await fetchTasksByUser(ctx.db, "user-a");

    expect(result).toHaveLength(1);
    expect(result[0]?.pomodoroCount).toBe(1);
    expect(result[0]?.totalMinutes).toBe(25);
  });

  it("タスクが無ければ空配列", async () => {
    const result = await fetchTasksByUser(ctx.db, "user-a");
    expect(result).toEqual([]);
  });
});

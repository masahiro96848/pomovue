import { beforeEach, describe, expect, it } from "vitest";

import { timeEntries } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../mutations";

import { fetchTaskById } from "./fetch-task";

import type { TestDb } from "@/test/utils/create-test-db";

describe("fetchTaskById", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクを返す", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "対象" });

    const result = await fetchTaskById(ctx.db, "user-a", created.id);

    expect(result?.id).toBe(created.id);
  });

  it("他ユーザーのタスクは undefined", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "A のタスク" });

    const result = await fetchTaskById(ctx.db, "user-b", created.id);

    expect(result).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const result = await fetchTaskById(ctx.db, "user-a", "missing-id");
    expect(result).toBeUndefined();
  });

  it("pomodoroCount と totalMinutes を集計して返す", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "集計対象" });
    await ctx.db.insert(timeEntries).values([
      {
        userId: "user-a",
        taskId: created.id,
        startedAt: new Date("2026-01-01T10:00:00"),
        endedAt: new Date("2026-01-01T10:25:00"),
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: true,
      },
      // 手動計測 → カウント外だが totalMinutes には含める
      {
        userId: "user-a",
        taskId: created.id,
        startedAt: new Date("2026-01-01T11:00:00"),
        endedAt: new Date("2026-01-01T11:15:00"),
        durationMinutes: 15,
        sessionType: "manual",
        completed: true,
      },
    ]);

    const result = await fetchTaskById(ctx.db, "user-a", created.id);

    expect(result?.pomodoroCount).toBe(1);
    expect(result?.totalMinutes).toBe(40);
  });

  it("time_entries が無ければ 0 / 0", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "エントリなし" });

    const result = await fetchTaskById(ctx.db, "user-a", created.id);

    expect(result?.pomodoroCount).toBe(0);
    expect(result?.totalMinutes).toBe(0);
  });
});

import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { pomodoroSchedules } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";

import { createPomodoroSchedule } from "./create-schedule";
import { deletePendingSchedules } from "./delete-schedules";

import type { TestDb } from "@/test/utils/create-test-db";

describe("deletePendingSchedules", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人の未通知スケジュールを全削除する", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await createPomodoroSchedule(ctx.db, "user-a", {
      taskId: task.id,
      notifyAt: "2026-06-01T10:25:00.000Z",
      sessionStart: "2026-06-01T10:00:00.000Z",
    });

    await deletePendingSchedules(ctx.db, "user-a");

    const rows = await ctx.db
      .select()
      .from(pomodoroSchedules)
      .where(eq(pomodoroSchedules.userId, "user-a"));
    expect(rows).toHaveLength(0);
  });

  it("通知済みスケジュールは削除しない", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await ctx.db.insert(pomodoroSchedules).values({
      userId: "user-a",
      taskId: task.id,
      notifyAt: new Date("2026-05-31T10:00:00.000Z"),
      sessionStart: new Date("2026-05-31T09:35:00.000Z"),
      notified: true,
    });

    await deletePendingSchedules(ctx.db, "user-a");

    const rows = await ctx.db
      .select()
      .from(pomodoroSchedules)
      .where(eq(pomodoroSchedules.userId, "user-a"));
    expect(rows).toHaveLength(1);
  });

  it("他ユーザーのスケジュールは削除しない", async () => {
    const taskB = await createTask(ctx.db, "user-b", { title: "B" });
    await createPomodoroSchedule(ctx.db, "user-b", {
      taskId: taskB.id,
      notifyAt: "2026-06-01T10:25:00.000Z",
      sessionStart: "2026-06-01T10:00:00.000Z",
    });

    await deletePendingSchedules(ctx.db, "user-a");

    const rows = await ctx.db
      .select()
      .from(pomodoroSchedules)
      .where(eq(pomodoroSchedules.userId, "user-b"));
    expect(rows).toHaveLength(1);
  });
});

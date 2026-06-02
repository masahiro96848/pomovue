import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { pomodoroSchedules } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";

import { createPomodoroSchedule } from "./create-schedule";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreatePomodoroScheduleInput } from "../types";

const baseInput = (
  taskId: string,
  overrides: Partial<CreatePomodoroScheduleInput> = {},
): CreatePomodoroScheduleInput => ({
  taskId,
  notifyAt: "2026-06-01T10:25:00.000Z",
  sessionStart: "2026-06-01T10:00:00.000Z",
  ...overrides,
});

describe("createPomodoroSchedule", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のタスクに対し作成でき notified: false で返す", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const row = await createPomodoroSchedule(ctx.db, "user-a", baseInput(task.id));

    expect(row.userId).toBe("user-a");
    expect(row.taskId).toBe(task.id);
    expect(row.notified).toBe(false);
    expect(row.fcmTokenId).toBeNull();
  });

  it("再作成は既存の未通知スケジュールを置き換える（1 件のみ残る）", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const first = await createPomodoroSchedule(ctx.db, "user-a", baseInput(task.id));
    const second = await createPomodoroSchedule(
      ctx.db,
      "user-a",
      baseInput(task.id, { notifyAt: "2026-06-01T11:25:00.000Z" }),
    );

    expect(second.id).not.toBe(first.id);

    const rows = await ctx.db
      .select()
      .from(pomodoroSchedules)
      .where(eq(pomodoroSchedules.userId, "user-a"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(second.id);
  });

  it("既存の通知済みスケジュールは置き換えで消えない", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    await ctx.db.insert(pomodoroSchedules).values({
      userId: "user-a",
      taskId: task.id,
      notifyAt: new Date("2026-05-31T10:00:00.000Z"),
      sessionStart: new Date("2026-05-31T09:35:00.000Z"),
      notified: true,
    });

    await createPomodoroSchedule(ctx.db, "user-a", baseInput(task.id));

    const rows = await ctx.db
      .select()
      .from(pomodoroSchedules)
      .where(eq(pomodoroSchedules.userId, "user-a"));
    expect(rows).toHaveLength(2);
  });

  it("他ユーザーの未通知スケジュールには影響しない", async () => {
    const taskA = await createTask(ctx.db, "user-a", { title: "A" });
    const taskB = await createTask(ctx.db, "user-b", { title: "B" });
    await createPomodoroSchedule(ctx.db, "user-b", baseInput(taskB.id));

    await createPomodoroSchedule(ctx.db, "user-a", baseInput(taskA.id));

    const rowsB = await ctx.db
      .select()
      .from(pomodoroSchedules)
      .where(eq(pomodoroSchedules.userId, "user-b"));
    expect(rowsB).toHaveLength(1);
  });

  it("他ユーザーのタスクを指定すると 404", async () => {
    const taskB = await createTask(ctx.db, "user-b", { title: "B のタスク" });
    await expect(
      createPomodoroSchedule(ctx.db, "user-a", baseInput(taskB.id)),
    ).rejects.toMatchObject({ code: "not_found" });
  });
});

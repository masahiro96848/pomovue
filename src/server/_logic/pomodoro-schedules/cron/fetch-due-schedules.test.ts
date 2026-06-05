import { beforeEach, describe, expect, it } from "vitest";

import { fcmTokens, pomodoroSchedules } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";

import { fetchDueSchedules } from "./fetch-due-schedules";

import type { TestDb } from "@/test/utils/create-test-db";

const NOW = new Date("2026-06-05T10:30:00.000Z");

describe("fetchDueSchedules", () => {
  let ctx: TestDb;
  let taskId: string;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    const task = await createTask(ctx.db, "user-a", { title: "集中タスク" });
    taskId = task.id;
  });

  const insertSchedule = async (
    notifyAt: string,
    notified = false,
    fcmTokenId: string | null = null,
  ) => {
    await ctx.db.insert(pomodoroSchedules).values({
      userId: "user-a",
      taskId,
      notifyAt: new Date(notifyAt),
      sessionStart: new Date("2026-06-05T10:00:00.000Z"),
      notified,
      fcmTokenId,
    });
  };

  it("notify_at 到来済みかつ未通知の行をタスク名・fcmTokenId つきで返す", async () => {
    const [token] = await ctx.db
      .insert(fcmTokens)
      .values({ userId: "user-a", token: "device-1" })
      .returning();
    await insertSchedule("2026-06-05T10:25:00.000Z", false, token!.id);

    const due = await fetchDueSchedules(ctx.db, NOW);

    expect(due).toHaveLength(1);
    expect(due[0]?.userId).toBe("user-a");
    expect(due[0]?.taskId).toBe(taskId);
    expect(due[0]?.taskTitle).toBe("集中タスク");
    expect(due[0]?.fcmTokenId).toBe(token!.id);
  });

  it("notify_at が未来の行は返さない", async () => {
    await insertSchedule("2026-06-05T11:00:00.000Z");
    const due = await fetchDueSchedules(ctx.db, NOW);
    expect(due).toHaveLength(0);
  });

  it("通知済み（notified=true）の行は返さない", async () => {
    await insertSchedule("2026-06-05T10:25:00.000Z", true);
    const due = await fetchDueSchedules(ctx.db, NOW);
    expect(due).toHaveLength(0);
  });

  it("古い順に並び limit で件数を絞る", async () => {
    await insertSchedule("2026-06-05T10:20:00.000Z");
    await insertSchedule("2026-06-05T10:10:00.000Z");
    await insertSchedule("2026-06-05T10:25:00.000Z");

    const due = await fetchDueSchedules(ctx.db, NOW, 2);

    expect(due).toHaveLength(2);
    expect(due[0]?.notifyAt.toISOString()).toBe("2026-06-05T10:10:00.000Z");
    expect(due[1]?.notifyAt.toISOString()).toBe("2026-06-05T10:20:00.000Z");
  });
});

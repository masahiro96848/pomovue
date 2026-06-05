import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { pomodoroSchedules } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";

import { markScheduleNotified } from "./mark-notified";

import type { TestDb } from "@/test/utils/create-test-db";

describe("markScheduleNotified", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  const insertSchedule = async (userId: string): Promise<string> => {
    const [row] = await ctx.db
      .insert(pomodoroSchedules)
      .values({
        userId,
        taskId: (await createTask(ctx.db, userId, { title: "t" })).id,
        notifyAt: new Date("2026-06-05T10:25:00.000Z"),
        sessionStart: new Date("2026-06-05T10:00:00.000Z"),
        notified: false,
      })
      .returning();
    return row!.id;
  };

  it("notified を true にする", async () => {
    const id = await insertSchedule("user-a");

    await markScheduleNotified(ctx.db, "user-a", id);

    const [row] = await ctx.db.select().from(pomodoroSchedules).where(eq(pomodoroSchedules.id, id));
    expect(row?.notified).toBe(true);
  });

  it("他ユーザーの行は更新しない", async () => {
    const id = await insertSchedule("user-a");

    await markScheduleNotified(ctx.db, "user-b", id);

    const [row] = await ctx.db.select().from(pomodoroSchedules).where(eq(pomodoroSchedules.id, id));
    expect(row?.notified).toBe(false);
  });
});

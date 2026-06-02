import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";

import { createTimeEntry } from "./create-time-entry";
import { updateTimeEntry } from "./update-time-entry";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../types";

const baseInput = (taskId: string): CreateTimeEntryInput => ({
  taskId,
  startedAt: "2026-06-01T10:00:00.000Z",
  endedAt: "2026-06-01T10:25:00.000Z",
  durationMinutes: 25,
  sessionType: "pomodoro",
  focusLevel: "high",
});

describe("updateTimeEntry", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("本人のエントリの集中度を更新できる", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const { entry } = await createTimeEntry(ctx.db, "user-a", baseInput(task.id));

    const updated = await updateTimeEntry(ctx.db, "user-a", entry.id, { focusLevel: "low" });
    expect(updated?.focusLevel).toBe("low");
  });

  it("null で集中度をクリアできる", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const { entry } = await createTimeEntry(ctx.db, "user-a", baseInput(task.id));

    const updated = await updateTimeEntry(ctx.db, "user-a", entry.id, { focusLevel: null });
    expect(updated?.focusLevel).toBeNull();
  });

  it("他ユーザーのエントリは更新できず undefined", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "A" });
    const { entry } = await createTimeEntry(ctx.db, "user-a", baseInput(task.id));

    const updated = await updateTimeEntry(ctx.db, "user-b", entry.id, { focusLevel: "low" });
    expect(updated).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const updated = await updateTimeEntry(ctx.db, "user-a", "missing-id", { focusLevel: "low" });
    expect(updated).toBeUndefined();
  });
});

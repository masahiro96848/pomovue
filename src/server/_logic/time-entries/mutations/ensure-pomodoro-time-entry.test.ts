import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";
import { fetchTimeEntriesByUser } from "../queries";

import { ensurePomodoroTimeEntry } from "./ensure-pomodoro-time-entry";

import type { TestDb } from "@/test/utils/create-test-db";

describe("ensurePomodoroTimeEntry", () => {
  let ctx: TestDb;
  let taskId: string;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    const task = await createTask(ctx.db, "user-a", { title: "集中タスク" });
    taskId = task.id;
  });

  it("sessionStart〜notifyAt から duration を算出し pomodoro として記録する", async () => {
    const id = await ensurePomodoroTimeEntry(ctx.db, "user-a", {
      taskId,
      sessionStart: new Date("2026-06-05T10:00:00.000Z"),
      notifyAt: new Date("2026-06-05T10:25:00.000Z"),
    });

    const rows = await fetchTimeEntriesByUser(ctx.db, "user-a");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(id);
    expect(rows[0]!.durationMinutes).toBe(25);
    expect(rows[0]!.sessionType).toBe("pomodoro");
    expect(rows[0]!.focusLevel).toBeNull();
    expect(rows[0]!.completed).toBe(true);
  });

  it("同一セッションの再実行は冪等で同じ id を返す（重複しない）", async () => {
    const args = {
      taskId,
      sessionStart: new Date("2026-06-05T10:00:00.000Z"),
      notifyAt: new Date("2026-06-05T10:25:00.000Z"),
    };
    const first = await ensurePomodoroTimeEntry(ctx.db, "user-a", args);
    const second = await ensurePomodoroTimeEntry(ctx.db, "user-a", args);

    expect(second).toBe(first);
    expect(await fetchTimeEntriesByUser(ctx.db, "user-a")).toHaveLength(1);
  });
});

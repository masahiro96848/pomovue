import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../../goals/mutations";

import { createTask } from "./create-task";

import type { TestDb } from "@/test/utils/create-test-db";

describe("createTask", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("最小入力でタスクを作成し、デフォルトが入る", async () => {
    const task = await createTask(ctx.db, "user-a", { title: "見積もる" });

    expect(task.id).toBeTruthy();
    expect(task.userId).toBe("user-a");
    expect(task.title).toBe("見積もる");
    expect(task.status).toBe("todo");
    expect(task.goalId).toBeNull();
    expect(task.description).toBeNull();
    expect(task.completedAt).toBeNull();
  });

  it("全フィールドを指定して作成でき、日時は Date に変換される", async () => {
    const task = await createTask(ctx.db, "user-a", {
      title: "設計する",
      description: "API 設計",
      priority: "high",
      scheduledDate: "2026-06-10",
      scheduledStartTime: "2026-06-10T09:00:00.000Z",
      scheduledEndTime: "2026-06-10T10:00:00.000Z",
      estimatedPomodoros: 3,
    });

    expect(task.description).toBe("API 設計");
    expect(task.priority).toBe("high");
    expect(task.scheduledDate).toBe("2026-06-10");
    expect(task.scheduledStartTime).toBeInstanceOf(Date);
    expect(task.scheduledStartTime?.toISOString()).toBe("2026-06-10T09:00:00.000Z");
    expect(task.estimatedPomodoros).toBe(3);
  });

  it("本人のゴールに紐付けられる", async () => {
    const goal = await createGoal(ctx.db, "user-a", { name: "プロジェクト" });

    const task = await createTask(ctx.db, "user-a", { title: "紐付け", goalId: goal.id });

    expect(task.goalId).toBe(goal.id);
  });

  it("他ユーザーのゴールには紐付けられず not_found を投げる", async () => {
    const goal = await createGoal(ctx.db, "user-b", { name: "B のゴール" });

    await expect(
      createTask(ctx.db, "user-a", { title: "乗っ取り", goalId: goal.id }),
    ).rejects.toThrow("ゴールが見つかりません");
  });
});

import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../../goals/mutations";

import { createTask } from "./create-task";
import { updateTask } from "./update-task";

import type { TestDb } from "@/test/utils/create-test-db";

describe("updateTask", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("フィールドを更新できる", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "旧" });

    const updated = await updateTask(ctx.db, "user-a", created.id, {
      title: "新",
      description: "詳細",
    });

    expect(updated?.title).toBe("新");
    expect(updated?.description).toBe("詳細");
  });

  it("status を done にすると completedAt が打刻される", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "完了させる" });

    const updated = await updateTask(ctx.db, "user-a", created.id, { status: "done" });

    expect(updated?.status).toBe("done");
    expect(updated?.completedAt).toBeInstanceOf(Date);
  });

  it("status を todo に戻すと completedAt がクリアされる", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "やり直す" });
    await updateTask(ctx.db, "user-a", created.id, { status: "done" });

    const reopened = await updateTask(ctx.db, "user-a", created.id, { status: "todo" });

    expect(reopened?.status).toBe("todo");
    expect(reopened?.completedAt).toBeNull();
  });

  it("null 指定でフィールドをクリアできる", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "x", description: "あとで消す" });

    const updated = await updateTask(ctx.db, "user-a", created.id, { description: null });

    expect(updated?.description).toBeNull();
  });

  it("addedToTodayAt を ISO 文字列で設定でき、Date に変換される", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "今日に追加" });

    const updated = await updateTask(ctx.db, "user-a", created.id, {
      addedToTodayAt: "2026-06-02T00:00:00.000Z",
    });

    expect(updated?.addedToTodayAt).toBeInstanceOf(Date);
    expect(updated?.addedToTodayAt?.toISOString()).toBe("2026-06-02T00:00:00.000Z");
  });

  it("空の入力なら現在値をそのまま返す", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "変更なし" });

    const result = await updateTask(ctx.db, "user-a", created.id, {});

    expect(result?.id).toBe(created.id);
    expect(result?.title).toBe("変更なし");
  });

  it("他ユーザーのゴールには付け替えられず not_found を投げる", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "対象" });
    const otherGoal = await createGoal(ctx.db, "user-b", { name: "B のゴール" });

    await expect(
      updateTask(ctx.db, "user-a", created.id, { goalId: otherGoal.id }),
    ).rejects.toThrow("ゴールが見つかりません");
  });

  it("他ユーザーのタスクは更新できない（undefined）", async () => {
    const created = await createTask(ctx.db, "user-a", { title: "A のタスク" });

    const result = await updateTask(ctx.db, "user-b", created.id, { title: "乗っ取り" });

    expect(result).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const result = await updateTask(ctx.db, "user-a", "missing-id", { title: "x" });
    expect(result).toBeUndefined();
  });
});

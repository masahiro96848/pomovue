import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "./create-goal";
import { updateGoal } from "./update-goal";

import type { TestDb } from "@/test/utils/create-test-db";

describe("updateGoal", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
  });

  it("フィールドを更新できる", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "旧名" });

    const updated = await updateGoal(ctx.db, "user-a", created.id, {
      name: "新名",
      status: "completed",
    });

    expect(updated?.name).toBe("新名");
    expect(updated?.status).toBe("completed");
  });

  it("空の入力なら現在値をそのまま返す", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "変更なし" });

    const result = await updateGoal(ctx.db, "user-a", created.id, {});

    expect(result?.id).toBe(created.id);
    expect(result?.name).toBe("変更なし");
  });

  it("他ユーザーのゴールは更新できない（undefined）", async () => {
    const created = await createGoal(ctx.db, "user-a", { name: "A のゴール" });

    const result = await updateGoal(ctx.db, "user-b", created.id, { name: "乗っ取り" });

    expect(result).toBeUndefined();
  });

  it("存在しない id は undefined", async () => {
    const result = await updateGoal(ctx.db, "user-a", "missing-id", { name: "x" });
    expect(result).toBeUndefined();
  });
});

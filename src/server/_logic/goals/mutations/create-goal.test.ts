import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "./create-goal";

import type { TestDb } from "@/test/utils/create-test-db";

describe("createGoal", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
  });

  it("最小入力でゴールを作成し、id と status のデフォルトが入る", async () => {
    const goal = await createGoal(ctx.db, "user-a", { name: "英語学習" });

    expect(goal.id).toBeTruthy();
    expect(goal.userId).toBe("user-a");
    expect(goal.name).toBe("英語学習");
    expect(goal.status).toBe("active");
    expect(goal.description).toBeNull();
    expect(goal.color).toBeNull();
  });

  it("全フィールドを指定して作成できる", async () => {
    const goal = await createGoal(ctx.db, "user-a", {
      name: "資格取得",
      description: "簿記2級",
      color: "#ff0000",
      startDate: "2026-06-01",
      endDate: "2026-12-31",
    });

    expect(goal.description).toBe("簿記2級");
    expect(goal.color).toBe("#ff0000");
    expect(goal.startDate).toBe("2026-06-01");
    expect(goal.endDate).toBe("2026-12-31");
  });

  it("渡した userId が必ず使われる", async () => {
    const goal = await createGoal(ctx.db, "user-a", { name: "テスト" });
    expect(goal.userId).toBe("user-a");
  });
});

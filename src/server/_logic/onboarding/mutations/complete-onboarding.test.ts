import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";
import { user } from "@external/auth/schema";
import { goals } from "@external/db/drizzle";

import { completeOnboarding } from "./complete-onboarding";

import type { TestDb } from "@/test/utils/create-test-db";

describe("completeOnboarding", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
  });

  it("ゴールなしで onboardedAt・週間目標・学習時間バケットを更新する", async () => {
    const result = await completeOnboarding(ctx.db, "user-a", {
      weeklyPomodoroGoal: 12,
      usagePurpose: "5-10",
    });

    expect(result.weeklyPomodoroGoal).toBe(12);
    expect(result.usagePurpose).toBe("5-10");
    expect(result.goal).toBeNull();
    expect(result.onboardedAt).toBeInstanceOf(Date);

    const [row] = await ctx.db.select().from(user).where(eq(user.id, "user-a"));
    expect(row?.weeklyPomodoroGoal).toBe(12);
    expect(row?.usagePurpose).toBe("5-10");
    expect(row?.onboardedAt).toBeInstanceOf(Date);
  });

  it("usagePurpose 未指定なら null になる", async () => {
    const result = await completeOnboarding(ctx.db, "user-a", { weeklyPomodoroGoal: 5 });

    expect(result.usagePurpose).toBeNull();

    const [row] = await ctx.db.select().from(user).where(eq(user.id, "user-a"));
    expect(row?.usagePurpose).toBeNull();
  });

  it("goal 指定時は同一 batch でゴールを作成し、user も更新される", async () => {
    const result = await completeOnboarding(ctx.db, "user-a", {
      weeklyPomodoroGoal: 25,
      usagePurpose: "10-20",
      goal: { name: "英語学習", color: "#f97316" },
    });

    expect(result.goal).not.toBeNull();
    expect(result.goal?.name).toBe("英語学習");
    expect(result.goal?.color).toBe("#f97316");
    expect(result.goal?.userId).toBe("user-a");

    const rows = await ctx.db.select().from(goals).where(eq(goals.userId, "user-a"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe("英語学習");

    const [row] = await ctx.db.select().from(user).where(eq(user.id, "user-a"));
    expect(row?.onboardedAt).toBeInstanceOf(Date);
    expect(row?.weeklyPomodoroGoal).toBe(25);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSundayUTC, toDateStringUTC } from "@shared/lib/date";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchReviewNotes } from "../../weekly-reviews/fetch-review-notes";
import { fetchProfile } from "../queries/fetch-profile";

import { updateWeeklyGoal } from "./update-weekly-goal";

import type { TestDb } from "@/test/utils/create-test-db";

describe("updateWeeklyGoal", () => {
  let ctx: TestDb;

  // 「今日」= 2026-05-20(水)。週開始(日曜 UTC)は 2026-05-17。
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T05:00:00.000Z"));

    ctx = await createTestDb();
    await ctx.seedUser("user-a");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("next_week はユーザー設定のみ更新し、週次レビューには反映しない", async () => {
    const result = await updateWeeklyGoal(ctx.db, "user-a", {
      weeklyPomodoroGoal: 30,
      applyFrom: "next_week",
    });
    expect(result).toEqual({ weeklyPomodoroGoal: 30, applyFrom: "next_week" });

    const profile = await fetchProfile(ctx.db, "user-a");
    expect(profile?.weeklyPomodoroGoal).toBe(30);

    const weekStart = toDateStringUTC(getSundayUTC(new Date()));
    const notes = await fetchReviewNotes(ctx.db, "user-a", weekStart);
    expect(notes).toBeNull();
  });

  it("this_week はユーザー設定と今週の goalSnapshot を更新する", async () => {
    const result = await updateWeeklyGoal(ctx.db, "user-a", {
      weeklyPomodoroGoal: 25,
      applyFrom: "this_week",
    });
    expect(result).toEqual({ weeklyPomodoroGoal: 25, applyFrom: "this_week" });

    const profile = await fetchProfile(ctx.db, "user-a");
    expect(profile?.weeklyPomodoroGoal).toBe(25);

    const notes = await fetchReviewNotes(ctx.db, "user-a", "2026-05-17");
    expect(notes?.goalSnapshot).toBe(25);
  });

  it("this_week の再実行は既存週次レビューの goalSnapshot を更新する（重複行を作らない）", async () => {
    await updateWeeklyGoal(ctx.db, "user-a", { weeklyPomodoroGoal: 10, applyFrom: "this_week" });
    await updateWeeklyGoal(ctx.db, "user-a", { weeklyPomodoroGoal: 40, applyFrom: "this_week" });

    const notes = await fetchReviewNotes(ctx.db, "user-a", "2026-05-17");
    expect(notes?.goalSnapshot).toBe(40);
  });
});

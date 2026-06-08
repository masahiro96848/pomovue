import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchReviewNotes } from "./fetch-review-notes";
import { upsertReviewNotes } from "./upsert-review";

import type { TestDb } from "@/test/utils/create-test-db";

const WEEK = "2026-05-17";

describe("fetchReviewNotes", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
    await ctx.seedUser("user-2");
  });

  it("未保存なら null", async () => {
    const result = await fetchReviewNotes(ctx.db, "user-1", WEEK);
    expect(result).toBeNull();
  });

  it("保存済みのメモを返す（goalSnapshot は未設定で null）", async () => {
    await upsertReviewNotes(ctx.db, "user-1", WEEK, { nextAction: "朝活", memo: "集中" });
    const result = await fetchReviewNotes(ctx.db, "user-1", WEEK);
    expect(result).toEqual({ nextAction: "朝活", memo: "集中", goalSnapshot: null });
  });

  it("他ユーザーのレビューは見えない", async () => {
    await upsertReviewNotes(ctx.db, "user-1", WEEK, { nextAction: "朝活", memo: "集中" });
    const result = await fetchReviewNotes(ctx.db, "user-2", WEEK);
    expect(result).toBeNull();
  });
});

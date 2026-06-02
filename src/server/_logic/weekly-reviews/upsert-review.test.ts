import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchReviewNotes } from "./fetch-review-notes";
import { upsertReviewNotes } from "./upsert-review";

import type { TestDb } from "@/test/utils/create-test-db";

const WEEK = "2026-05-17";

describe("upsertReviewNotes", () => {
  let ctx: TestDb;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-1");
  });

  it("新規作成して nextAction / memo を返す", async () => {
    const result = await upsertReviewNotes(ctx.db, "user-1", WEEK, {
      nextAction: "来週は朝活",
      memo: "今週は集中できた",
    });
    expect(result).toEqual({ nextAction: "来週は朝活", memo: "今週は集中できた" });
  });

  it("同一週の再 upsert は既存行を更新する（重複行を作らない）", async () => {
    await upsertReviewNotes(ctx.db, "user-1", WEEK, { nextAction: "A", memo: "B" });
    const result = await upsertReviewNotes(ctx.db, "user-1", WEEK, { nextAction: "C", memo: null });

    expect(result).toEqual({ nextAction: "C", memo: null });
    const notes = await fetchReviewNotes(ctx.db, "user-1", WEEK);
    expect(notes).toEqual({ nextAction: "C", memo: null, goalSnapshot: null });
  });

  it("null を渡すと値をクリアする", async () => {
    await upsertReviewNotes(ctx.db, "user-1", WEEK, { nextAction: "X", memo: "Y" });
    const result = await upsertReviewNotes(ctx.db, "user-1", WEEK, {
      nextAction: null,
      memo: null,
    });
    expect(result).toEqual({ nextAction: null, memo: null });
  });
});

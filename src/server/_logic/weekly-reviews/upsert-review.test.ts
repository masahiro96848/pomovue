/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { upsertReviewNotes } from "./upsert-review";

const createMockPrisma = () => ({ weeklyReview: { upsert: vi.fn() } });

const USER_ID = "user-1";
const WEEK_START = new Date("2026-05-17T00:00:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("upsertReviewNotes", () => {
  it("update / create の両方に nextAction と memo を渡す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.weeklyReview.upsert.mockResolvedValue({
      nextAction: "来週は朝活",
      memo: "今週は集中できた",
    });

    await upsertReviewNotes(mockPrisma as any, USER_ID, WEEK_START, {
      nextAction: "来週は朝活",
      memo: "今週は集中できた",
    });

    expect(mockPrisma.weeklyReview.upsert).toHaveBeenCalledWith({
      where: {
        userId_weekStartDate: { userId: USER_ID, weekStartDate: WEEK_START },
      },
      update: { nextAction: "来週は朝活", memo: "今週は集中できた" },
      create: {
        userId: USER_ID,
        weekStartDate: WEEK_START,
        nextAction: "来週は朝活",
        memo: "今週は集中できた",
      },
      select: { nextAction: true, memo: true },
    });
  });

  it("upsert の結果をそのまま返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.weeklyReview.upsert.mockResolvedValue({
      nextAction: null,
      memo: null,
    });

    const result = await upsertReviewNotes(mockPrisma as any, USER_ID, WEEK_START, {
      nextAction: null,
      memo: null,
    });

    expect(result).toEqual({ nextAction: null, memo: null });
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchCompletedTotals } from "./fetch-completed-totals";

const createMockPrisma = () => ({
  timeEntry: { aggregate: vi.fn() },
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchCompletedTotals", () => {
  it("aggregate の結果をそのままマップする", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 42 },
      _sum: { durationMinutes: 1050 },
    });

    const result = await fetchCompletedTotals(mockPrisma as any, "user-1");

    expect(result).toEqual({ totalPomodoros: 42, totalMinutes: 1050 });
  });

  it("durationMinutes の合計が null のとき totalMinutes は 0", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 0 },
      _sum: { durationMinutes: null },
    });

    const result = await fetchCompletedTotals(mockPrisma as any, "user-1");

    expect(result).toEqual({ totalPomodoros: 0, totalMinutes: 0 });
  });
});

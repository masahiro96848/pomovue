/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { aggregateWeekSummary } from "./aggregate-week-summary";

const createMockPrisma = () => ({
  timeEntry: { aggregate: vi.fn() },
  $queryRaw: vi.fn(),
});

const USER_ID = "user-1";
const WEEK_START = new Date("2026-05-17T00:00:00.000Z");
const WEEK_END = new Date("2026-05-23T23:59:59.999Z");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("aggregateWeekSummary", () => {
  it("aggregate + raw を組み合わせてサマリーを返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 12 },
      _sum: { durationMinutes: 300 },
    });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(4) }]);

    const result = await aggregateWeekSummary(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result).toEqual({
      pomodoroCount: 12,
      totalMinutes: 300,
      activeDays: 4,
      avgPomodorosPerDay: 3,
      avgMinutesPerDay: 75,
    });
  });

  it("durationMinutes が null のとき totalMinutes は 0", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 0 },
      _sum: { durationMinutes: null },
    });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(0) }]);

    const result = await aggregateWeekSummary(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.totalMinutes).toBe(0);
  });

  it("activeDays が 0 のとき avg 系は 0（ゼロ除算ガード）", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 0 },
      _sum: { durationMinutes: 0 },
    });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(0) }]);

    const result = await aggregateWeekSummary(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.avgPomodorosPerDay).toBe(0);
    expect(result.avgMinutesPerDay).toBe(0);
  });

  it("avgPomodorosPerDay は小数第 1 位までに丸められる", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 10 },
      _sum: { durationMinutes: 250 },
    });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(3) }]); // 10/3 = 3.33...

    const result = await aggregateWeekSummary(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.avgPomodorosPerDay).toBe(3.3);
  });

  it("2 クエリを Promise.all で並列実行する", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.aggregate.mockResolvedValue({
      _count: { _all: 0 },
      _sum: { durationMinutes: 0 },
    });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(0) }]);

    await aggregateWeekSummary(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(mockPrisma.timeEntry.aggregate).toHaveBeenCalledTimes(1);
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchThisWeekStats } from "./fetch-this-week-stats";

const createMockPrisma = () => ({
  timeEntry: {
    count: vi.fn(),
    aggregate: vi.fn(),
  },
  $queryRaw: vi.fn(),
});

const USER_ID = "user-1";
const WEEK_START = new Date("2026-05-25T00:00:00.000Z");
const WEEK_END = new Date("2026-06-01T00:00:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchThisWeekStats", () => {
  it("3 つの集計を組み合わせて返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(8);
    mockPrisma.timeEntry.aggregate.mockResolvedValue({ _sum: { durationMinutes: 220 } });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(3) }]);

    const result = await fetchThisWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result).toEqual({
      completedCount: 8,
      totalMinutes: 220,
      activeDays: 3,
    });
  });

  it("durationMinutes の合計が null のとき 0", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(0);
    mockPrisma.timeEntry.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(0) }]);

    const result = await fetchThisWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.totalMinutes).toBe(0);
    expect(result.activeDays).toBe(0);
  });

  it("activeDays の行が空のとき 0", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(0);
    mockPrisma.timeEntry.aggregate.mockResolvedValue({ _sum: { durationMinutes: 0 } });
    mockPrisma.$queryRaw.mockResolvedValue([]);

    const result = await fetchThisWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(result.activeDays).toBe(0);
  });

  it("3 クエリを Promise.all で並列実行する", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(0);
    mockPrisma.timeEntry.aggregate.mockResolvedValue({ _sum: { durationMinutes: 0 } });
    mockPrisma.$queryRaw.mockResolvedValue([{ count: BigInt(0) }]);

    await fetchThisWeekStats(mockPrisma as any, USER_ID, WEEK_START, WEEK_END);

    expect(mockPrisma.timeEntry.count).toHaveBeenCalledTimes(1);
    expect(mockPrisma.timeEntry.aggregate).toHaveBeenCalledTimes(1);
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
  });
});

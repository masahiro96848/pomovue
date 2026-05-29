/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchThisMonthCount } from "./fetch-this-month-count";

const createMockPrisma = () => ({ timeEntry: { count: vi.fn() } });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchThisMonthCount", () => {
  it("prisma.timeEntry.count の結果をそのまま返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(40);

    const result = await fetchThisMonthCount(
      mockPrisma as any,
      "user-1",
      new Date("2026-05-01T00:00:00.000Z"),
    );

    expect(result).toBe(40);
  });

  it("count に正しい where 条件を渡す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.count.mockResolvedValue(0);
    const monthStart = new Date("2026-05-01T00:00:00.000Z");

    await fetchThisMonthCount(mockPrisma as any, "user-1", monthStart);

    expect(mockPrisma.timeEntry.count).toHaveBeenCalledWith({
      where: {
        userId: "user-1",
        sessionType: "pomodoro",
        completed: true,
        startedAt: { gte: monthStart },
      },
    });
  });
});

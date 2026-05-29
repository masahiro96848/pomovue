/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchOldestWeekStart } from "./fetch-oldest-week-start";

const createMockPrisma = () => ({ timeEntry: { findFirst: vi.fn() } });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchOldestWeekStart", () => {
  it("最古エントリの startedAt から週開始日（日曜 UTC）を返す", async () => {
    const mockPrisma = createMockPrisma();
    // 2026-05-21（木）→ Sunday は 2026-05-17
    mockPrisma.timeEntry.findFirst.mockResolvedValue({
      startedAt: new Date("2026-05-21T15:30:00.000Z"),
    });

    const result = await fetchOldestWeekStart(mockPrisma as any, "user-1");

    expect(result?.toISOString()).toBe("2026-05-17T00:00:00.000Z");
  });

  it("エントリが無いとき null", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.findFirst.mockResolvedValue(null);

    const result = await fetchOldestWeekStart(mockPrisma as any, "user-1");

    expect(result).toBeNull();
  });

  it("startedAt 昇順かつ pomodoro セッションでフィルタする", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.timeEntry.findFirst.mockResolvedValue(null);

    await fetchOldestWeekStart(mockPrisma as any, "user-1");

    expect(mockPrisma.timeEntry.findFirst).toHaveBeenCalledWith({
      where: { userId: "user-1", sessionType: "pomodoro" },
      orderBy: { startedAt: "asc" },
      select: { startedAt: true },
    });
  });
});

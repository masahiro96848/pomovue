/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchDayCounts } from "./fetch-day-counts";

const createMockPrisma = () => ({ $queryRaw: vi.fn() });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchDayCounts", () => {
  it("bigint count を number に変換する", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([
      { day: "2026-05-29", count: BigInt(5) },
      { day: "2026-05-28", count: BigInt(3) },
    ]);

    const result = await fetchDayCounts(mockPrisma as any, "user-1");

    expect(result).toEqual([
      { day: "2026-05-29", count: 5 },
      { day: "2026-05-28", count: 3 },
    ]);
    expect(typeof result[0]!.count).toBe("number");
  });

  it("結果が空のとき空配列を返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([]);

    const result = await fetchDayCounts(mockPrisma as any, "user-1");

    expect(result).toEqual([]);
  });
});

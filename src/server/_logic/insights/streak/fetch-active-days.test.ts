/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchActiveDays } from "./fetch-active-days";

const createMockPrisma = () => ({
  $queryRaw: vi.fn(),
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchActiveDays", () => {
  it("DB から返ってきた行を day 配列に変換する", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([
      { day: "2026-05-29" },
      { day: "2026-05-28" },
      { day: "2026-05-27" },
    ]);

    const result = await fetchActiveDays(mockPrisma as any, "user-1", 365);

    expect(result).toEqual(["2026-05-29", "2026-05-28", "2026-05-27"]);
  });

  it("DB の結果が空のときは空配列を返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([]);

    const result = await fetchActiveDays(mockPrisma as any, "user-1", 365);

    expect(result).toEqual([]);
  });

  it("$queryRaw を 1 回だけ呼ぶ", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([]);

    await fetchActiveDays(mockPrisma as any, "user-1", 365);

    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
  });
});

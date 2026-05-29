/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchMonthlySummary } from "./fetch-monthly-summary";

const createMockPrisma = () => ({ $queryRaw: vi.fn() });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchMonthlySummary", () => {
  it("bigint を number に変換し avgPerDay を算出する", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([
      {
        month: "2026-05",
        pomodoro_count: BigInt(40),
        total_minutes: BigInt(1000),
        active_days: BigInt(20),
      },
    ]);

    const result = await fetchMonthlySummary(
      mockPrisma as any,
      "user-1",
      new Date("2025-12-01T00:00:00.000Z"),
      6,
    );

    expect(result).toEqual([
      {
        month: "2026-05",
        pomodoroCount: 40,
        totalMinutes: 1000,
        activeDays: 20,
        avgPerDay: 2,
      },
    ]);
  });

  it("activeDays が 0 のとき avgPerDay は 0（ゼロ除算ガード）", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([
      {
        month: "2026-05",
        pomodoro_count: BigInt(0),
        total_minutes: BigInt(0),
        active_days: BigInt(0),
      },
    ]);

    const result = await fetchMonthlySummary(
      mockPrisma as any,
      "user-1",
      new Date("2026-05-01T00:00:00.000Z"),
      6,
    );

    expect(result[0]!.avgPerDay).toBe(0);
  });

  it("avgPerDay は小数第 1 位までに丸められる", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([
      {
        month: "2026-05",
        pomodoro_count: BigInt(40),
        total_minutes: BigInt(1000),
        active_days: BigInt(15), // 40/15 = 2.6666...
      },
    ]);

    const result = await fetchMonthlySummary(
      mockPrisma as any,
      "user-1",
      new Date("2026-05-01T00:00:00.000Z"),
      6,
    );

    expect(result[0]!.avgPerDay).toBe(2.7);
  });

  it("結果が空のとき空配列を返す", async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.$queryRaw.mockResolvedValue([]);

    const result = await fetchMonthlySummary(
      mockPrisma as any,
      "user-1",
      new Date("2026-05-01T00:00:00.000Z"),
      6,
    );

    expect(result).toEqual([]);
  });
});

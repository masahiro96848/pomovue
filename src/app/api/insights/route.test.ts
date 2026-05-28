/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      aggregate: vi.fn(),
      count: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { GET } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" };

const setupEmptyAggregates = () => {
  vi.mocked(prisma.timeEntry.aggregate).mockResolvedValue({
    _count: { _all: 0 },
    _sum: { durationMinutes: 0 },
  } as any);
  vi.mocked(prisma.timeEntry.count).mockResolvedValue(0);
  vi.mocked(prisma.$queryRaw).mockResolvedValue([] as any);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser as any,
    supabase: {} as any,
  });
});

describe("GET /api/insights", () => {
  it("インサイトデータを返す（totalPomodoros, currentStreak, monthlySummary など）", async () => {
    vi.mocked(prisma.timeEntry.aggregate)
      // 完了サマリー (totalPomodoros, totalMinutes)
      .mockResolvedValueOnce({
        _count: { _all: 3 },
        _sum: { durationMinutes: 75 },
      } as any)
      // 今週の作業時間
      .mockResolvedValueOnce({
        _count: { _all: 0 },
        _sum: { durationMinutes: 0 },
      } as any);

    vi.mocked(prisma.timeEntry.count)
      .mockResolvedValueOnce(0) // thisWeek
      .mockResolvedValueOnce(0); // thisMonth

    vi.mocked(prisma.$queryRaw)
      // 日別カウント
      .mockResolvedValueOnce([
        { day: "2024-01-01", count: BigInt(1) },
        { day: "2024-01-02", count: BigInt(1) },
        { day: "2024-01-03", count: BigInt(1) },
      ] as any)
      // 今週の活動日数
      .mockResolvedValueOnce([{ count: BigInt(0) }] as any)
      // 月別サマリー
      .mockResolvedValueOnce([
        {
          month: "2024-01",
          pomodoro_count: BigInt(3),
          total_minutes: BigInt(75),
          active_days: BigInt(3),
        },
      ] as any);

    const res = await GET();

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty("totalPomodoros", 3);
    expect(body.data).toHaveProperty("totalMinutes", 75);
    expect(body.data).toHaveProperty("currentStreak");
    expect(body.data).toHaveProperty("longestStreak");
    expect(body.data).toHaveProperty("thisWeek");
    expect(body.data).toHaveProperty("thisWeekMinutes");
    expect(body.data).toHaveProperty("thisWeekActiveDays");
    expect(body.data).toHaveProperty("thisMonth");
    expect(body.data).toHaveProperty("bestDay");
    expect(body.data).toHaveProperty("avgPerDay");
    expect(body.data).toHaveProperty("monthlySummary");
    expect(Array.isArray(body.data.monthlySummary)).toBe(true);
  });

  it("データが空の場合はゼロを返す", async () => {
    setupEmptyAggregates();
    vi.mocked(prisma.$queryRaw)
      .mockResolvedValueOnce([] as any) // 日別カウント
      .mockResolvedValueOnce([{ count: BigInt(0) }] as any) // 今週活動日数
      .mockResolvedValueOnce([] as any); // 月別サマリー

    const res = await GET();

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.totalPomodoros).toBe(0);
    expect(body.data.totalMinutes).toBe(0);
    expect(body.data.currentStreak).toBe(0);
    expect(body.data.longestStreak).toBe(0);
    expect(body.data.thisWeekMinutes).toBe(0);
    expect(body.data.thisWeekActiveDays).toBe(0);
    expect(body.data.bestDay).toBeNull();
    expect(body.data.avgPerDay).toBe(0);
  });
});

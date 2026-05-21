/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { GET } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser as any,
    supabase: {} as any,
  });
});

describe("GET /api/insights", () => {
  it("インサイトデータを返す（totalPomodoros, currentStreak, monthlySummary など）", async () => {
    const completedEntries = [
      { startedAt: new Date("2024-01-01T09:00:00Z"), durationMinutes: 25 },
      { startedAt: new Date("2024-01-02T09:00:00Z"), durationMinutes: 25 },
      { startedAt: new Date("2024-01-03T09:00:00Z"), durationMinutes: 25 },
    ];
    const interruptedEntries = [
      { startedAt: new Date("2024-01-01T10:00:00Z"), durationMinutes: 15 },
    ];
    vi.mocked(prisma.timeEntry.findMany)
      .mockResolvedValueOnce(completedEntries as any)
      .mockResolvedValueOnce(interruptedEntries as any);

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
    vi.mocked(prisma.timeEntry.findMany).mockResolvedValueOnce([]).mockResolvedValueOnce([]);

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

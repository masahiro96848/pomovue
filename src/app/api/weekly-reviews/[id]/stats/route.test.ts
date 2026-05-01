/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    weeklyReview: {
      findUnique: vi.fn(),
    },
    timeEntry: {
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";
import { createRequest } from "@test/utils/create-request";

import { GET } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser as any,
    supabase: {} as any,
  });
});

describe("GET /api/weekly-reviews/[id]/stats", () => {
  it("週次レビューの統計データを返す（byDayOfWeek, byGoal, byFocusLevel, interruptionStats）", async () => {
    const review = {
      id: "review-123",
      userId: "user-123",
      weekStartDate: new Date("2024-01-01T00:00:00Z"),
    };
    const completedEntries = [
      {
        id: "entry-1",
        startedAt: new Date("2024-01-01T09:00:00Z"), // 月曜日
        durationMinutes: 25,
        focusLevel: "high",
        task: { goal: { name: "ゴール1", color: "#ff0000" } },
      },
      {
        id: "entry-2",
        startedAt: new Date("2024-01-02T10:00:00Z"), // 火曜日
        durationMinutes: 25,
        focusLevel: "medium",
        task: { goal: null },
      },
    ];
    const interruptedEntries = [
      {
        id: "entry-3",
        startedAt: new Date("2024-01-01T11:00:00Z"),
        interruptionReason: "external",
      },
    ];

    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(review as any);
    vi.mocked(prisma.timeEntry.findMany)
      .mockResolvedValueOnce(completedEntries as any)
      .mockResolvedValueOnce(interruptedEntries as any);

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews/review-123/stats" });
    const params = Promise.resolve({ id: "review-123" });
    const res = await GET(req, { params });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty("byDayOfWeek");
    expect(body.data).toHaveProperty("byGoal");
    expect(body.data).toHaveProperty("byFocusLevel");
    expect(body.data).toHaveProperty("interruptionStats");
    expect(body.data.byDayOfWeek).toHaveLength(7);
    expect(body.data.interruptionStats.completedCount).toBe(2);
    expect(body.data.interruptionStats.interruptedCount).toBe(1);
  });

  it("レビューが見つからない場合は 404 を返す", async () => {
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews/nonexistent/stats" });
    const params = Promise.resolve({ id: "nonexistent" });
    const res = await GET(req, { params });

    expect(res.status).toBe(404);
  });
});

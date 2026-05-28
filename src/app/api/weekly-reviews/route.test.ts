/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      findFirst: vi.fn(),
      aggregate: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    weeklyReview: {
      findUnique: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { GET } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" } as unknown as User;

const setupEmptyAggregates = () => {
  vi.mocked(prisma.timeEntry.aggregate).mockResolvedValue({
    _count: { _all: 0 },
    _sum: { durationMinutes: 0 },
  } as any);
  vi.mocked(prisma.timeEntry.count).mockResolvedValue(0);
  vi.mocked(prisma.timeEntry.groupBy).mockResolvedValue([] as any);
  vi.mocked(prisma.$queryRaw).mockResolvedValue([] as any);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
});

// ─── GET /api/weekly-reviews ───

describe("GET /api/weekly-reviews", () => {
  const basePath = "/api/weekly-reviews";

  it("TimeEntry がない場合は review: null を返す", async () => {
    vi.mocked(prisma.timeEntry.findFirst).mockResolvedValue(null);
    setupEmptyAggregates();
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: basePath });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.review).toBeNull();
    expect(json.data.stats).toBeNull();
  });

  it("TimeEntry がある場合は review と stats を返す", async () => {
    vi.mocked(prisma.timeEntry.findFirst).mockResolvedValue({
      startedAt: new Date("2026-05-11T00:00:00.000Z"),
    } as any);
    setupEmptyAggregates();
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: `${basePath}?start=2026-05-11` });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.review).not.toBeNull();
    expect(json.data.review.weekStartDate).toBe("2026-05-11");
    expect(json.data.stats).not.toBeNull();
  });
});

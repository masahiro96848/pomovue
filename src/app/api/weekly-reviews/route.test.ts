/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");
vi.mock("@external/client/db/prisma", () => ({
  prisma: { weeklyReview: { findUnique: vi.fn() } },
}));
vi.mock("@server/_logic/weekly-reviews/aggregate-week-stats");
vi.mock("@server/_logic/weekly-reviews/aggregate-week-summary");
vi.mock("@server/_logic/weekly-reviews/build-navigation");
vi.mock("@server/_logic/weekly-reviews/fetch-oldest-week-start");
vi.mock("@server/_logic/weekly-reviews/upsert-review");

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";
import { aggregateWeekStats } from "@server/_logic/weekly-reviews/aggregate-week-stats";
import { aggregateWeekSummary } from "@server/_logic/weekly-reviews/aggregate-week-summary";
import { buildNavigation } from "@server/_logic/weekly-reviews/build-navigation";
import { fetchOldestWeekStart } from "@server/_logic/weekly-reviews/fetch-oldest-week-start";
import { upsertReviewNotes } from "@server/_logic/weekly-reviews/upsert-review";

import { createRequest } from "@test/utils/create-request";

import { GET, PATCH } from "./route";

import type { SupabaseClient, User } from "@supabase/supabase-js";

const mockUser = { id: "user-1", email: "test@example.com" } as unknown as User;

const emptySummary = {
  pomodoroCount: 0,
  totalMinutes: 0,
  activeDays: 0,
  avgPomodorosPerDay: 0,
  avgMinutesPerDay: 0,
};

const emptyStats = {
  summary: emptySummary,
  byDayOfWeek: [],
  byGoal: [],
  byFocusLevel: [],
  interruptionStats: {
    completedCount: 0,
    interruptedCount: 0,
    interruptionRate: 0,
    byReason: [],
  },
  byTimeOfDay: [],
  maxStreak: 0,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
  vi.mocked(aggregateWeekStats).mockResolvedValue(emptyStats);
  vi.mocked(aggregateWeekSummary).mockResolvedValue(emptySummary);
  vi.mocked(buildNavigation).mockReturnValue({ prevWeekStart: null, nextWeekStart: null });
  vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);
});

describe("GET /api/weekly-reviews", () => {
  it("TimeEntry が無い（oldestWeekStart=null）とき review/stats が null", async () => {
    vi.mocked(fetchOldestWeekStart).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews" });
    const res = await GET(req);
    const json = (await res.json()) as { data: any };

    expect(res.status).toBe(200);
    expect(json.data.review).toBeNull();
    expect(json.data.stats).toBeNull();
    expect(res.headers.get("Cache-Control")).toBe("private, max-age=0");
  });

  it("データがあるとき review と stats を返す", async () => {
    vi.mocked(fetchOldestWeekStart).mockResolvedValue(new Date("2026-04-01T00:00:00.000Z"));

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews?start=2026-05-17" });
    const res = await GET(req);
    const json = (await res.json()) as { data: any };

    expect(res.status).toBe(200);
    expect(json.data.review).not.toBeNull();
    expect(json.data.review.weekStartDate).toBe("2026-05-17");
    expect(json.data.review.weekEndDate).toBe("2026-05-23");
    expect(json.data.stats).not.toBeNull();
  });

  it("過去週の Cache-Control に COMPLETED_WEEK preset が設定される", async () => {
    vi.mocked(fetchOldestWeekStart).mockResolvedValue(new Date("2026-01-01T00:00:00.000Z"));

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews?start=2026-04-12" });
    const res = await GET(req);

    expect(res.headers.get("Cache-Control")).toBe(
      "private, s-maxage=60, stale-while-revalidate=300",
    );
  });

  it("4 つの _logic を並列で呼び出す", async () => {
    vi.mocked(fetchOldestWeekStart).mockResolvedValue(new Date("2026-04-01T00:00:00.000Z"));

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews" });
    await GET(req);

    expect(fetchOldestWeekStart).toHaveBeenCalledTimes(1);
    expect(aggregateWeekStats).toHaveBeenCalledTimes(1);
    expect(aggregateWeekSummary).toHaveBeenCalledTimes(1);
    expect(prisma.weeklyReview.findUnique).toHaveBeenCalledTimes(1);
  });

  it("prevWeekSummary は 0 件のとき null", async () => {
    vi.mocked(fetchOldestWeekStart).mockResolvedValue(new Date("2026-04-01T00:00:00.000Z"));
    vi.mocked(aggregateWeekSummary).mockResolvedValue(emptySummary);

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews" });
    const res = await GET(req);
    const json = (await res.json()) as { data: any };

    expect(json.data.prevWeekSummary).toBeNull();
  });

  it("requireAuth が失敗したら 401", async () => {
    const { AppError } = await import("@lib/errors");
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const req = createRequest({ method: "GET", path: "/api/weekly-reviews" });
    const res = await GET(req);

    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/weekly-reviews", () => {
  it("upsertReviewNotes を呼び結果を返す", async () => {
    vi.mocked(upsertReviewNotes).mockResolvedValue({
      nextAction: "来週は朝活する",
      memo: "今週は集中できた",
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/weekly-reviews",
      body: {
        weekStartDate: "2026-05-17",
        nextAction: "来週は朝活する",
        memo: "今週は集中できた",
      },
    });
    const res = await PATCH(req);
    const json = (await res.json()) as { data: any };

    expect(res.status).toBe(200);
    expect(json.data).toEqual({
      nextAction: "来週は朝活する",
      memo: "今週は集中できた",
    });
    expect(upsertReviewNotes).toHaveBeenCalledWith(
      expect.anything(),
      mockUser.id,
      new Date("2026-05-17T00:00:00.000Z"),
      { nextAction: "来週は朝活する", memo: "今週は集中できた" },
    );
  });

  it("nextAction / memo を省略すると null として保存される", async () => {
    vi.mocked(upsertReviewNotes).mockResolvedValue({ nextAction: null, memo: null });

    const req = createRequest({
      method: "PATCH",
      path: "/api/weekly-reviews",
      body: { weekStartDate: "2026-05-17" },
    });
    await PATCH(req);

    expect(upsertReviewNotes).toHaveBeenCalledWith(
      expect.anything(),
      mockUser.id,
      expect.any(Date),
      { nextAction: null, memo: null },
    );
  });
});

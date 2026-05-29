/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");
vi.mock("@external/client/db/prisma", () => ({ prisma: {} }));
vi.mock("@server/_logic/insights/fetch-completed-totals");
vi.mock("@server/_logic/insights/fetch-day-counts");
vi.mock("@server/_logic/insights/fetch-monthly-summary");
vi.mock("@server/_logic/insights/fetch-this-month-count");
vi.mock("@server/_logic/insights/fetch-this-week-stats");

import { requireAuth } from "@lib/api-auth";
import { fetchCompletedTotals } from "@server/_logic/insights/fetch-completed-totals";
import { fetchDayCounts } from "@server/_logic/insights/fetch-day-counts";
import { fetchMonthlySummary } from "@server/_logic/insights/fetch-monthly-summary";
import { fetchThisMonthCount } from "@server/_logic/insights/fetch-this-month-count";
import { fetchThisWeekStats } from "@server/_logic/insights/fetch-this-week-stats";

import { GET } from "./route";

import type { SupabaseClient, User } from "@supabase/supabase-js";

const mockUser = { id: "user-1", email: "test@example.com" } as unknown as User;

const setupDefaultMocks = () => {
  vi.mocked(fetchCompletedTotals).mockResolvedValue({ totalPomodoros: 0, totalMinutes: 0 });
  vi.mocked(fetchDayCounts).mockResolvedValue([]);
  vi.mocked(fetchThisWeekStats).mockResolvedValue({
    completedCount: 0,
    totalMinutes: 0,
    activeDays: 0,
  });
  vi.mocked(fetchThisMonthCount).mockResolvedValue(0);
  vi.mocked(fetchMonthlySummary).mockResolvedValue([]);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
  setupDefaultMocks();
});

describe("GET /api/insights", () => {
  it("データが揃っているとき正しい形のレスポンスを返す", async () => {
    vi.mocked(fetchCompletedTotals).mockResolvedValue({
      totalPomodoros: 100,
      totalMinutes: 2500,
    });
    vi.mocked(fetchDayCounts).mockResolvedValue([
      { day: "2026-05-29", count: 5 },
      { day: "2026-05-28", count: 3 },
    ]);
    vi.mocked(fetchThisWeekStats).mockResolvedValue({
      completedCount: 8,
      totalMinutes: 220,
      activeDays: 2,
    });
    vi.mocked(fetchThisMonthCount).mockResolvedValue(40);
    vi.mocked(fetchMonthlySummary).mockResolvedValue([
      { month: "2026-05", pomodoroCount: 40, totalMinutes: 1000, activeDays: 15, avgPerDay: 2.7 },
    ]);

    const res = await GET();
    const json = (await res.json()) as { data: any };

    expect(res.status).toBe(200);
    expect(json.data.totalPomodoros).toBe(100);
    expect(json.data.totalMinutes).toBe(2500);
    expect(json.data.thisWeek).toBe(8);
    expect(json.data.thisWeekMinutes).toBe(220);
    expect(json.data.thisWeekActiveDays).toBe(2);
    expect(json.data.thisMonth).toBe(40);
    expect(json.data.avgPerDay).toBe(50); // 100 / 2 active days
    expect(json.data.bestDay).toEqual({ date: "2026-05-29", count: 5 });
    expect(json.data.monthlySummary).toHaveLength(1);
  });

  it("dayCounts が空のとき avgPerDay=0, bestDay=null, currentStreak=0", async () => {
    const res = await GET();
    const json = (await res.json()) as { data: any };

    expect(res.status).toBe(200);
    expect(json.data.avgPerDay).toBe(0);
    expect(json.data.bestDay).toBeNull();
    expect(json.data.currentStreak).toBe(0);
    expect(json.data.longestStreak).toBe(0);
  });

  it("Cache-Control に INSIGHTS プリセットが設定される", async () => {
    const res = await GET();
    expect(res.headers.get("Cache-Control")).toBe(
      "private, s-maxage=30, stale-while-revalidate=120",
    );
  });

  it("5 つの _logic が並列で呼ばれる", async () => {
    await GET();

    expect(fetchCompletedTotals).toHaveBeenCalledTimes(1);
    expect(fetchDayCounts).toHaveBeenCalledTimes(1);
    expect(fetchThisWeekStats).toHaveBeenCalledTimes(1);
    expect(fetchThisMonthCount).toHaveBeenCalledTimes(1);
    expect(fetchMonthlySummary).toHaveBeenCalledTimes(1);

    expect(fetchCompletedTotals).toHaveBeenCalledWith(expect.anything(), mockUser.id);
    expect(fetchDayCounts).toHaveBeenCalledWith(expect.anything(), mockUser.id);
  });

  it("requireAuth が失敗したら 401 を返す", async () => {
    const { AppError } = await import("@lib/errors");
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const res = await GET();
    expect(res.status).toBe(401);
  });
});

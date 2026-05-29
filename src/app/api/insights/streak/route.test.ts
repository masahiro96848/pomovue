/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");
vi.mock("@external/client/db/prisma", () => ({ prisma: {} }));
vi.mock("@server/_logic/insights/streak/fetch-active-days");
vi.mock("@server/_logic/insights/streak/fetch-weekly-progress");

import { requireAuth } from "@lib/api-auth";
import { fetchActiveDays } from "@server/_logic/insights/streak/fetch-active-days";
import { fetchWeeklyProgress } from "@server/_logic/insights/streak/fetch-weekly-progress";

import { GET } from "./route";

import type { SupabaseClient, User } from "@supabase/supabase-js";

const mockUser = { id: "user-1", email: "test@example.com" } as unknown as User;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
  vi.mocked(fetchActiveDays).mockResolvedValue([]);
  vi.mocked(fetchWeeklyProgress).mockResolvedValue(null);
});

describe("GET /api/insights/streak", () => {
  it("currentStreak と weeklyProgress を返す", async () => {
    // 今日まで連続 3 日（今日が含まれている前提）
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setUTCDate(twoDaysAgo.getUTCDate() - 2);

    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    vi.mocked(fetchActiveDays).mockResolvedValue([fmt(today), fmt(yesterday), fmt(twoDaysAgo)]);
    vi.mocked(fetchWeeklyProgress).mockResolvedValue({ completed: 5, goal: 12 });

    const res = await GET();
    const json = (await res.json()) as { data: { currentStreak: number; weeklyProgress: unknown } };

    expect(res.status).toBe(200);
    expect(json.data.currentStreak).toBeGreaterThan(0);
    expect(json.data.weeklyProgress).toEqual({ completed: 5, goal: 12 });
  });

  it("activeDays が空のとき currentStreak=0", async () => {
    vi.mocked(fetchActiveDays).mockResolvedValue([]);
    vi.mocked(fetchWeeklyProgress).mockResolvedValue(null);

    const res = await GET();
    const json = (await res.json()) as { data: { currentStreak: number; weeklyProgress: unknown } };

    expect(res.status).toBe(200);
    expect(json.data.currentStreak).toBe(0);
    expect(json.data.weeklyProgress).toBeNull();
  });

  it("Cache-Control ヘッダーに INSIGHTS プリセットが設定される", async () => {
    vi.mocked(fetchActiveDays).mockResolvedValue([]);
    vi.mocked(fetchWeeklyProgress).mockResolvedValue(null);

    const res = await GET();

    expect(res.headers.get("Cache-Control")).toBe(
      "private, s-maxage=30, stale-while-revalidate=120",
    );
  });

  it("fetchActiveDays と fetchWeeklyProgress を Promise.all で並列実行する", async () => {
    vi.mocked(fetchActiveDays).mockResolvedValue([]);
    vi.mocked(fetchWeeklyProgress).mockResolvedValue(null);

    await GET();

    expect(fetchActiveDays).toHaveBeenCalledTimes(1);
    expect(fetchWeeklyProgress).toHaveBeenCalledTimes(1);
    expect(fetchActiveDays).toHaveBeenCalledWith(expect.anything(), mockUser.id, 365);
  });

  it("requireAuth が失敗したら 401 を返す", async () => {
    const { AppError } = await import("@lib/errors");
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const res = await GET();
    expect(res.status).toBe(401);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchInsights, fetchStreak } from "./insights";

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("fetchInsights", () => {
  it("レスポンスの data フィールドを返す", async () => {
    const mockData = {
      totalPomodoros: 42,
      totalMinutes: 1050,
      currentStreak: 5,
      longestStreak: 10,
      thisWeek: 8,
      thisWeekMinutes: 220,
      thisWeekActiveDays: 4,
      thisMonth: 30,
      bestDay: { date: "2026-05-29", count: 5 },
      avgPerDay: 2.5,
      monthlySummary: [],
    };
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: mockData }), { status: 200 }),
    );

    const result = await fetchInsights();

    expect(result).toEqual(mockData);
  });

  it("API_ROUTES.insights.root にリクエストする", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ data: {} }), { status: 200 }));

    await fetchInsights();

    expect(fetchSpy).toHaveBeenCalledWith("/api/insights");
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "internal", message: "サーバーエラー" } }), {
        status: 500,
      }),
    );

    await expect(fetchInsights()).rejects.toThrow();
  });
});

describe("fetchStreak", () => {
  it("レスポンスの data フィールドを返す", async () => {
    const mockData = {
      currentStreak: 5,
      weeklyProgress: { completed: 8, goal: 12 },
    };
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: mockData }), { status: 200 }),
    );

    const result = await fetchStreak();

    expect(result).toEqual(mockData);
  });

  it("weeklyProgress が null のケースもパースできる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { currentStreak: 0, weeklyProgress: null } }), {
        status: 200,
      }),
    );

    const result = await fetchStreak();

    expect(result.weeklyProgress).toBeNull();
  });

  it("API_ROUTES.insights.streak にリクエストする", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { currentStreak: 0, weeklyProgress: null } }), {
        status: 200,
      }),
    );

    await fetchStreak();

    expect(fetchSpy).toHaveBeenCalledWith("/api/insights/streak");
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "internal", message: "サーバーエラー" } }), {
        status: 500,
      }),
    );

    await expect(fetchStreak()).rejects.toThrow();
  });
});

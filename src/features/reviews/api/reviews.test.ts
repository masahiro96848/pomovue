import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchWeeklyReviewByWeek, upsertWeeklyReview } from "./reviews";

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("fetchWeeklyReviewByWeek", () => {
  it("weekStart 指定で start クエリパラメータを付与する", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            review: null,
            prevWeekSummary: null,
            stats: null,
            navigation: { prevWeekStart: null, nextWeekStart: null },
          },
        }),
        { status: 200 },
      ),
    );

    await fetchWeeklyReviewByWeek("2026-05-17");

    expect(fetchSpy).toHaveBeenCalledWith("/api/weekly-reviews?start=2026-05-17");
  });

  it("weekStart が null のときクエリパラメータなし", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            review: null,
            prevWeekSummary: null,
            stats: null,
            navigation: { prevWeekStart: null, nextWeekStart: null },
          },
        }),
        { status: 200 },
      ),
    );

    await fetchWeeklyReviewByWeek(null);

    expect(fetchSpy).toHaveBeenCalledWith("/api/weekly-reviews");
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "internal", message: "..." } }), {
        status: 500,
      }),
    );

    await expect(fetchWeeklyReviewByWeek(null)).rejects.toThrow();
  });
});

describe("upsertWeeklyReview", () => {
  it("PATCH リクエストとして body を送信する", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ data: { nextAction: "n", memo: "m" } }), { status: 200 }),
      );

    await upsertWeeklyReview({ weekStartDate: "2026-05-17", nextAction: "n", memo: "m" });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/weekly-reviews",
      expect.objectContaining({
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      }),
    );
    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as {
      weekStartDate: string;
    };
    expect(body.weekStartDate).toBe("2026-05-17");
  });

  it("レスポンスの data フィールドを返す", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { nextAction: "やる", memo: "メモ" } }), {
        status: 200,
      }),
    );

    const result = await upsertWeeklyReview({ weekStartDate: "2026-05-17" });

    expect(result).toEqual({ nextAction: "やる", memo: "メモ" });
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "internal", message: "..." } }), {
        status: 500,
      }),
    );

    await expect(upsertWeeklyReview({ weekStartDate: "2026-05-17" })).rejects.toThrow();
  });
});

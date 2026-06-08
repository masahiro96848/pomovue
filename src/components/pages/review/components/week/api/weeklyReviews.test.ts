import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { fetchWeeklyReview } from "./weeklyReviews";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn() },
}));

const mockGet = apiClient.GET as unknown as Mock;

const emptyData = {
  review: null,
  prevWeekSummary: null,
  stats: null,
  navigation: { prevWeekStart: null, nextWeekStart: null },
};

describe("fetchWeeklyReview", () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it("start 指定時に query.start を渡して data.data を返す", async () => {
    mockGet.mockResolvedValue({ data: { data: emptyData }, error: undefined });

    await expect(fetchWeeklyReview("2026-05-24")).resolves.toEqual(emptyData);
    expect(mockGet).toHaveBeenCalledWith("/api/weekly-reviews", {
      params: { query: { start: "2026-05-24" } },
    });
  });

  it("start が null のとき query.start を undefined にする", async () => {
    mockGet.mockResolvedValue({ data: { data: emptyData }, error: undefined });

    await fetchWeeklyReview(null);
    expect(mockGet).toHaveBeenCalledWith("/api/weekly-reviews", {
      params: { query: { start: undefined } },
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "取得失敗" } },
    });

    await expect(fetchWeeklyReview(null)).rejects.toThrow("取得失敗");
  });
});

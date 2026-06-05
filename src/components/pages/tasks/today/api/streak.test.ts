import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { fetchStreak } from "./streak";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn() },
}));

const mockGet = apiClient.GET as unknown as Mock;

describe("fetchStreak", () => {
  beforeEach(() => mockGet.mockReset());

  it("成功時に data.data を返す", async () => {
    const streak = {
      currentStreak: 5,
      weeklyProgress: { completed: 12, goal: 20 },
    };
    mockGet.mockResolvedValue({ data: { data: streak }, error: undefined });

    await expect(fetchStreak()).resolves.toEqual(streak);
    expect(mockGet).toHaveBeenCalledWith("/api/insights/streak");
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "取得失敗" } },
    });

    await expect(fetchStreak()).rejects.toThrow("取得失敗");
  });
});

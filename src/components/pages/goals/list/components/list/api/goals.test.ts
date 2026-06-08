import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { fetchGoals } from "./goals";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn() },
}));

const mockGet = apiClient.GET as unknown as Mock;

describe("fetchGoals", () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it("成功時に data.data を返す", async () => {
    const goals = [
      {
        id: "g1",
        userId: "u1",
        name: "学習",
        status: "active",
        createdAt: "2026-06-01T00:00:00.000Z",
        updatedAt: "2026-06-01T00:00:00.000Z",
      },
    ];
    mockGet.mockResolvedValue({ data: { data: goals }, error: undefined });

    await expect(fetchGoals()).resolves.toEqual(goals);
    expect(mockGet).toHaveBeenCalledWith("/api/goals");
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "取得失敗" } },
    });

    await expect(fetchGoals()).rejects.toThrow("取得失敗");
  });
});

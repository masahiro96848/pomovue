import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { fetchWeeklyGoal } from "./weeklyGoal";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn() },
}));

const mockGet = apiClient.GET as unknown as Mock;

describe("fetchWeeklyGoal", () => {
  beforeEach(() => mockGet.mockReset());

  it("成功時に data.data を返す", async () => {
    const weeklyGoal = {
      weeklyPomodoroGoal: 20,
      completedPomodoros: 3,
      byGoal: [{ goalId: "g1", goalName: "仕事", goalColor: "#f00", donePomodoros: 3 }],
    };
    mockGet.mockResolvedValue({ data: { data: weeklyGoal }, error: undefined });

    await expect(fetchWeeklyGoal()).resolves.toEqual(weeklyGoal);
    expect(mockGet).toHaveBeenCalledWith("/api/insights/weekly-goal");
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "取得失敗" } },
    });

    await expect(fetchWeeklyGoal()).rejects.toThrow("取得失敗");
  });
});

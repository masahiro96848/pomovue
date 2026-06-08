import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { completeOnboarding } from "./onboarding";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { POST: vi.fn() },
}));

const mockPost = apiClient.POST as unknown as Mock;

describe("completeOnboarding", () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it("成功時に結果を返す", async () => {
    const result = {
      onboardedAt: "2026-06-04T00:00:00.000Z",
      weeklyPomodoroGoal: 12,
      usagePurpose: "5-10",
      goal: null,
    };
    mockPost.mockResolvedValue({ data: { data: result }, error: undefined });

    const input = { weeklyPomodoroGoal: 12, usagePurpose: "5-10" as const };
    await expect(completeOnboarding(input)).resolves.toEqual(result);
    expect(mockPost).toHaveBeenCalledWith("/api/onboarding", { body: input });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPost.mockResolvedValue({
      data: undefined,
      error: { error: { code: "validation_error", message: "完了失敗" } },
    });

    await expect(completeOnboarding({ weeklyPomodoroGoal: 12 })).rejects.toThrow("完了失敗");
  });
});

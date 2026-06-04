import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { updateGoal } from "./goals";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { PATCH: vi.fn() },
}));

const mockPatch = apiClient.PATCH as unknown as Mock;

describe("updateGoal", () => {
  beforeEach(() => {
    mockPatch.mockReset();
  });

  it("成功時に更新後のゴールを返し、path と body を渡す", async () => {
    const goal = {
      id: "g1",
      userId: "u1",
      name: "学習(更新)",
      status: "completed",
      createdAt: "2026-06-01T00:00:00.000Z",
      updatedAt: "2026-06-02T00:00:00.000Z",
    };
    mockPatch.mockResolvedValue({ data: { data: goal }, error: undefined });

    const input = { name: "学習(更新)", status: "completed" as const };
    await expect(updateGoal("g1", input)).resolves.toEqual(goal);
    expect(mockPatch).toHaveBeenCalledWith("/api/goals/{id}", {
      params: { path: { id: "g1" } },
      body: input,
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPatch.mockResolvedValue({
      data: undefined,
      error: { error: { code: "not_found", message: "更新失敗" } },
    });

    await expect(updateGoal("g1", { name: "x" })).rejects.toThrow("更新失敗");
  });
});

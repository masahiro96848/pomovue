import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { createGoal } from "./goals";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { POST: vi.fn() },
}));

const mockPost = apiClient.POST as unknown as Mock;

describe("createGoal", () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it("成功時に作成したゴールを返す", async () => {
    const goal = {
      id: "g1",
      userId: "u1",
      name: "学習",
      status: "active",
      createdAt: "2026-06-01T00:00:00.000Z",
      updatedAt: "2026-06-01T00:00:00.000Z",
    };
    mockPost.mockResolvedValue({ data: { data: goal }, error: undefined });

    const input = { name: "学習" };
    await expect(createGoal(input)).resolves.toEqual(goal);
    expect(mockPost).toHaveBeenCalledWith("/api/goals", { body: input });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPost.mockResolvedValue({
      data: undefined,
      error: { error: { code: "validation_error", message: "作成失敗" } },
    });

    await expect(createGoal({ name: "学習" })).rejects.toThrow("作成失敗");
  });
});

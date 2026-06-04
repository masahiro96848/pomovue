import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { deleteGoal } from "./goals";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { DELETE: vi.fn() },
}));

const mockDelete = apiClient.DELETE as unknown as Mock;

describe("deleteGoal", () => {
  beforeEach(() => {
    mockDelete.mockReset();
  });

  it("成功時に解決し、path を渡す", async () => {
    mockDelete.mockResolvedValue({ data: undefined, error: undefined });

    await expect(deleteGoal("g1")).resolves.toBeUndefined();
    expect(mockDelete).toHaveBeenCalledWith("/api/goals/{id}", {
      params: { path: { id: "g1" } },
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockDelete.mockResolvedValue({
      data: undefined,
      error: { error: { code: "not_found", message: "削除失敗" } },
    });

    await expect(deleteGoal("g1")).rejects.toThrow("削除失敗");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { upsertReviewNote } from "./weeklyReviews";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { PATCH: vi.fn() },
}));

const mockPatch = apiClient.PATCH as unknown as Mock;

describe("upsertReviewNote", () => {
  beforeEach(() => {
    mockPatch.mockReset();
  });

  it("成功時に body を渡して data.data を返す", async () => {
    const note = { nextAction: null, memo: "今週がんばった" };
    mockPatch.mockResolvedValue({ data: { data: note }, error: undefined });

    const input = { weekStartDate: "2026-05-24", memo: "今週がんばった" };
    await expect(upsertReviewNote(input)).resolves.toEqual(note);
    expect(mockPatch).toHaveBeenCalledWith("/api/weekly-reviews", { body: input });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPatch.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "保存失敗" } },
    });

    await expect(upsertReviewNote({ weekStartDate: "2026-05-24" })).rejects.toThrow("保存失敗");
  });
});

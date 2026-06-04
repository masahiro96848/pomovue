import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { createTimeEntry, updateTimeEntry } from "./timeEntries";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() },
}));

const mockPost = apiClient.POST as unknown as Mock;
const mockPatch = apiClient.PATCH as unknown as Mock;

const sampleInput = {
  taskId: "t1",
  startedAt: "2026-06-04T00:00:00.000Z",
  endedAt: "2026-06-04T00:25:00.000Z",
  durationMinutes: 25,
  focusLevel: null,
  sessionType: "pomodoro",
  completed: true,
} as const;

describe("createTimeEntry", () => {
  beforeEach(() => mockPost.mockReset());

  it("成功時に作成された entry の id を返す", async () => {
    mockPost.mockResolvedValue({ data: { data: { id: "e1" } }, error: undefined });

    await expect(createTimeEntry(sampleInput)).resolves.toBe("e1");
    expect(mockPost).toHaveBeenCalledWith("/api/time-entries", { body: sampleInput });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPost.mockResolvedValue({
      data: undefined,
      error: { error: { code: "validation_error", message: "作成失敗" } },
    });

    await expect(createTimeEntry(sampleInput)).rejects.toThrow("作成失敗");
  });
});

describe("updateTimeEntry", () => {
  beforeEach(() => mockPatch.mockReset());

  it("成功時は例外を投げない", async () => {
    mockPatch.mockResolvedValue({ data: { data: { id: "e1" } }, error: undefined });

    await expect(updateTimeEntry("e1", { focusLevel: "high" })).resolves.toBeUndefined();
    expect(mockPatch).toHaveBeenCalledWith("/api/time-entries/{id}", {
      params: { path: { id: "e1" } },
      body: { focusLevel: "high" },
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPatch.mockResolvedValue({
      data: undefined,
      error: { error: { code: "not_found", message: "更新失敗" } },
    });

    await expect(updateTimeEntry("e1", { focusLevel: "low" })).rejects.toThrow("更新失敗");
  });
});

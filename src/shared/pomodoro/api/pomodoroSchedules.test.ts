import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { createPomodoroSchedule, deletePomodoroSchedules } from "./pomodoroSchedules";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { POST: vi.fn(), DELETE: vi.fn() },
}));

const mockPost = apiClient.POST as unknown as Mock;
const mockDelete = apiClient.DELETE as unknown as Mock;

const sampleInput = {
  taskId: "t1",
  notifyAt: "2026-06-05T10:25:00.000Z",
  sessionStart: "2026-06-05T10:00:00.000Z",
} as const;

describe("createPomodoroSchedule", () => {
  beforeEach(() => mockPost.mockReset());

  it("成功時は例外を投げない", async () => {
    mockPost.mockResolvedValue({ data: { data: { id: "s1" } }, error: undefined });

    await expect(createPomodoroSchedule(sampleInput)).resolves.toBeUndefined();
    expect(mockPost).toHaveBeenCalledWith("/api/pomodoro-schedules", { body: sampleInput });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPost.mockResolvedValue({
      data: undefined,
      error: { error: { code: "not_found", message: "作成失敗" } },
    });

    await expect(createPomodoroSchedule(sampleInput)).rejects.toThrow("作成失敗");
  });
});

describe("deletePomodoroSchedules", () => {
  beforeEach(() => mockDelete.mockReset());

  it("成功時は例外を投げない", async () => {
    mockDelete.mockResolvedValue({ data: { data: { deleted: true } }, error: undefined });

    await expect(deletePomodoroSchedules()).resolves.toBeUndefined();
    expect(mockDelete).toHaveBeenCalledWith("/api/pomodoro-schedules");
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockDelete.mockResolvedValue({
      data: undefined,
      error: { error: { code: "unauthorized", message: "削除失敗" } },
    });

    await expect(deletePomodoroSchedules()).rejects.toThrow("削除失敗");
  });
});

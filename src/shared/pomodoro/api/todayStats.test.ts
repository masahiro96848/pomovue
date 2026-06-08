import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { fetchTodayPomodoroStats } from "./todayStats";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn() },
}));

const mockGet = apiClient.GET as unknown as Mock;

const entry = (overrides: { completed: boolean; durationMinutes: number }) => ({
  id: "e",
  userId: "u1",
  taskId: "t1",
  startedAt: "2026-06-04T00:00:00.000Z",
  endedAt: "2026-06-04T00:25:00.000Z",
  sessionType: "pomodoro",
  createdAt: "2026-06-04T00:25:00.000Z",
  updatedAt: "2026-06-04T00:25:00.000Z",
  ...overrides,
});

describe("fetchTodayPomodoroStats", () => {
  beforeEach(() => mockGet.mockReset());

  it("完了数と合計時間を集計して返す", async () => {
    mockGet.mockResolvedValue({
      data: {
        data: [
          entry({ completed: true, durationMinutes: 25 }),
          entry({ completed: false, durationMinutes: 10 }),
          entry({ completed: true, durationMinutes: 25 }),
        ],
      },
      error: undefined,
    });

    await expect(fetchTodayPomodoroStats()).resolves.toEqual({
      completedCount: 2,
      totalMinutes: 60,
    });
  });

  it("pomodoro の当日範囲で問い合わせる", async () => {
    mockGet.mockResolvedValue({ data: { data: [] }, error: undefined });

    await fetchTodayPomodoroStats();

    const [path, options] = mockGet.mock.calls[0]!;
    expect(path).toBe("/api/time-entries");
    expect(options.params.query.sessionType).toBe("pomodoro");
    expect(typeof options.params.query.from).toBe("string");
    expect(typeof options.params.query.to).toBe("string");
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "取得失敗" } },
    });

    await expect(fetchTodayPomodoroStats()).rejects.toThrow("取得失敗");
  });
});

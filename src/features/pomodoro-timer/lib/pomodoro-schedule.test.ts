import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createPomodoroSchedule, deletePomodoroSchedule } from "./pomodoro-schedule";

describe("createPomodoroSchedule", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("正常な登録で true を返す", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });

    const result = await createPomodoroSchedule(
      "task-1",
      "2026-05-13T12:00:00Z",
      "2026-05-13T11:35:00Z",
      "fcm-token-1",
    );

    expect(result).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/pomodoro-schedules"),
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: "task-1",
          notifyAt: "2026-05-13T12:00:00Z",
          sessionStart: "2026-05-13T11:35:00Z",
          fcmTokenId: "fcm-token-1",
        }),
      }),
    );
  });

  it("fcmTokenId が null の場合もリクエストボディに含まれる", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });

    await createPomodoroSchedule("task-1", "2026-05-13T12:00:00Z", "2026-05-13T11:35:00Z");

    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: JSON.stringify({
          taskId: "task-1",
          notifyAt: "2026-05-13T12:00:00Z",
          sessionStart: "2026-05-13T11:35:00Z",
          fcmTokenId: null,
        }),
      }),
    );
  });

  it("API がエラーを返した場合 false を返す", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });

    const result = await createPomodoroSchedule(
      "task-1",
      "2026-05-13T12:00:00Z",
      "2026-05-13T11:35:00Z",
    );

    expect(result).toBe(false);
  });

  it("ネットワークエラーの場合 false を返す", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

    const result = await createPomodoroSchedule(
      "task-1",
      "2026-05-13T12:00:00Z",
      "2026-05-13T11:35:00Z",
    );

    expect(result).toBe(false);
  });
});

describe("deletePomodoroSchedule", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("正常な削除で true を返す", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });

    const result = await deletePomodoroSchedule();

    expect(result).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/pomodoro-schedules"),
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("API がエラーを返した場合 false を返す", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });

    const result = await deletePomodoroSchedule();

    expect(result).toBe(false);
  });

  it("ネットワークエラーの場合 false を返す", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

    const result = await deletePomodoroSchedule();

    expect(result).toBe(false);
  });
});

import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useUpdateWeeklyGoal } from "./useUpdateWeeklyGoal";

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useUpdateWeeklyGoal", () => {
  it("PATCH /api/settings/weekly-goal にリクエストする", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { weeklyPomodoroGoal: 6, applyFrom: "next_week" } }), {
        status: 200,
      }),
    );

    const { result } = renderHook(() => useUpdateWeeklyGoal());
    await result.current.execute({ weeklyPomodoroGoal: 6 });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/settings/weekly-goal",
      expect.objectContaining({
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      }),
    );
    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as {
      weeklyPomodoroGoal: number;
      applyFrom?: string;
    };
    expect(body.weeklyPomodoroGoal).toBe(6);
  });

  it("applyFrom を渡すとリクエストボディに含まれる", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { weeklyPomodoroGoal: 10, applyFrom: "this_week" } }), {
        status: 200,
      }),
    );

    const { result } = renderHook(() => useUpdateWeeklyGoal());
    await result.current.execute({ weeklyPomodoroGoal: 10, applyFrom: "this_week" });

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as {
      weeklyPomodoroGoal: number;
      applyFrom?: string;
    };
    expect(body.applyFrom).toBe("this_week");
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "validation_error", message: "..." } }), {
        status: 422,
      }),
    );

    const { result } = renderHook(() => useUpdateWeeklyGoal());
    await expect(result.current.execute({ weeklyPomodoroGoal: 6 })).rejects.toThrow();
  });
});

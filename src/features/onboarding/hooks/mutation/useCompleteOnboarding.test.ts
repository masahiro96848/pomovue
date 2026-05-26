import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCompleteOnboarding } from "./useCompleteOnboarding";

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useCompleteOnboarding", () => {
  it("POST /api/onboarding/complete にリクエストする", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }));

    const { result } = renderHook(() => useCompleteOnboarding());
    await result.current.execute({ usagePurpose: "study" });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/onboarding/complete",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  it("全項目を含むリクエストボディを送信できる", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }));

    const { result } = renderHook(() => useCompleteOnboarding());
    await result.current.execute({
      usagePurpose: "study",
      weeklyPomodoroGoal: 10,
      goal: { name: "資格取得", color: "#3b82f6", duration: "3m" },
      enableNotification: true,
    });

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as Record<string, unknown>;
    expect(body.usagePurpose).toBe("study");
    expect(body.weeklyPomodoroGoal).toBe(10);
    expect(body.goal).toEqual({ name: "資格取得", color: "#3b82f6", duration: "3m" });
    expect(body.enableNotification).toBe(true);
  });

  it("空の input でもリクエストできる（全項目スキップ扱い）", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }));

    const { result } = renderHook(() => useCompleteOnboarding());
    await result.current.execute({});

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as Record<string, unknown>;
    expect(body).toEqual({});
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "validation_error", message: "..." } }), {
        status: 422,
      }),
    );

    const { result } = renderHook(() => useCompleteOnboarding());
    await expect(result.current.execute({ usagePurpose: "study" })).rejects.toThrow();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  deleteAccount,
  fetchProfile,
  updatePassword,
  updateProfile,
  updateWeeklyGoal,
} from "./settings";

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("fetchProfile", () => {
  it("レスポンスの data を返す", async () => {
    const mockProfile = {
      id: "u1",
      email: "a@b.c",
      name: "山田",
      timezone: "Asia/Tokyo",
      weeklyPomodoroGoal: 12,
      createdAt: "2026-05-01T00:00:00.000Z",
    };
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: mockProfile }), { status: 200 }),
    );

    const result = await fetchProfile();

    expect(result).toEqual(mockProfile);
  });

  it("レスポンスが ok でなければ例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(fetchProfile()).rejects.toThrow();
  });
});

describe("updateProfile", () => {
  it("PATCH リクエストで name を送る", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await updateProfile({ name: "新しい名前" });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/settings/profile",
      expect.objectContaining({ method: "PATCH" }),
    );
    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as { name: string };
    expect(body.name).toBe("新しい名前");
  });

  it("ok でなければ例外", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(updateProfile({ name: "x" })).rejects.toThrow();
  });
});

describe("updatePassword", () => {
  it("currentPassword / newPassword を body に含む", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await updatePassword({ currentPassword: "old", newPassword: "new" });

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as {
      currentPassword: string;
      newPassword: string;
    };
    expect(body.currentPassword).toBe("old");
    expect(body.newPassword).toBe("new");
  });

  it("ok でなければ例外", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(updatePassword({ currentPassword: "old", newPassword: "new" })).rejects.toThrow();
  });
});

describe("deleteAccount", () => {
  it("DELETE リクエストする", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await deleteAccount();

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/settings/account",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("ok でなければ例外", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(deleteAccount()).rejects.toThrow();
  });
});

describe("updateWeeklyGoal", () => {
  it("weeklyPomodoroGoal を body に含む", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await updateWeeklyGoal({ weeklyPomodoroGoal: 12 });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/settings/weekly-goal",
      expect.objectContaining({ method: "PATCH" }),
    );
    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as {
      weeklyPomodoroGoal: number;
    };
    expect(body.weeklyPomodoroGoal).toBe(12);
  });

  it("applyFrom を渡すとリクエストボディに含まれる", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await updateWeeklyGoal({ weeklyPomodoroGoal: 10, applyFrom: "this_week" });

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]!.body as string) as {
      applyFrom?: string;
    };
    expect(body.applyFrom).toBe("this_week");
  });

  it("ok でなければ例外", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 422 }));
    await expect(updateWeeklyGoal({ weeklyPomodoroGoal: 6 })).rejects.toThrow();
  });
});

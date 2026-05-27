/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => {
  const userUpdate = vi.fn();
  const goalCreate = vi.fn();
  return {
    prisma: {
      user: { update: userUpdate },
      goal: { create: goalCreate },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          user: { update: userUpdate },
          goal: { create: goalCreate },
        }),
      ),
    },
  };
});

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { POST } from "./route";

const mockUser = { id: "user-1", email: "test@example.com" } as unknown as User;
const updateUserMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  updateUserMock.mockResolvedValue({ data: { user: mockUser }, error: null });
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {
      auth: { updateUser: updateUserMock },
    } as unknown as SupabaseClient,
  });
  vi.mocked(prisma.user.update).mockResolvedValue({} as never);
  vi.mocked(prisma.goal.create).mockResolvedValue({} as never);
});

describe("POST /api/onboarding/complete", () => {
  it("空の body でも 200（全項目スキップ扱い・onboardedAt のみセット）", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: {},
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    expect(prisma.user.update).toHaveBeenCalledTimes(1);
    const updateArgs = vi.mocked(prisma.user.update).mock.calls[0]![0]! as any;
    expect(updateArgs.where).toEqual({ id: mockUser.id });
    expect(updateArgs.data.onboardedAt).toBeInstanceOf(Date);
    expect(updateArgs.data.usagePurpose).toBeUndefined();
    expect(updateArgs.data.weeklyPomodoroGoal).toBeUndefined();
    expect(prisma.goal.create).not.toHaveBeenCalled();
  });

  it("バリデーション: 不正な usagePurpose で 422", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: { usagePurpose: "invalid_value" },
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("バリデーション: 範囲外の weeklyPomodoroGoal で 422", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: { weeklyPomodoroGoal: 51 },
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("バリデーション: goal.color が不正な形式で 422", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: { goal: { name: "資格取得", color: "not-a-hex" } },
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("usagePurpose のみ指定: User の usagePurpose と onboardedAt を更新、Goal は作らない", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: { usagePurpose: "study" },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const updateArgs = vi.mocked(prisma.user.update).mock.calls[0]![0]! as any;
    expect(updateArgs.data.usagePurpose).toBe("study");
    expect(prisma.goal.create).not.toHaveBeenCalled();
  });

  it("全項目指定: User 更新 + Goal 作成が $transaction 内で実行される", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: {
        usagePurpose: "study",
        weeklyPomodoroGoal: 10,
        goal: { name: "資格取得", color: "#3b82f6", duration: "3m" },
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
    expect(prisma.goal.create).toHaveBeenCalledTimes(1);

    const goalArgs = vi.mocked(prisma.goal.create).mock.calls[0]![0]! as any;
    expect(goalArgs.data.userId).toBe(mockUser.id);
    expect(goalArgs.data.name).toBe("資格取得");
    expect(goalArgs.data.color).toBe("#3b82f6");
    expect(goalArgs.data.startDate).toBeInstanceOf(Date);
    expect(goalArgs.data.endDate).toBeInstanceOf(Date);
  });

  it("goal.duration=none で Goal.endDate が null になる", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: {
        goal: { name: "副業案件", color: "#3b82f6", duration: "none" },
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const goalArgs = vi.mocked(prisma.goal.create).mock.calls[0]![0]! as any;
    expect(goalArgs.data.endDate).toBeNull();
  });

  it("goal.duration 未指定で Goal.endDate が null になる", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: {
        goal: { name: "資格取得", color: "#3b82f6" },
      },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const goalArgs = vi.mocked(prisma.goal.create).mock.calls[0]![0]! as any;
    expect(goalArgs.data.endDate).toBeNull();
  });

  it("完了時に Supabase user_metadata.pmv_onboarded を true に更新する", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: { usagePurpose: "study" },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    expect(updateUserMock).toHaveBeenCalledTimes(1);
    expect(updateUserMock).toHaveBeenCalledWith({
      data: { pmv_onboarded: true },
    });
  });

  it("バリデーション失敗時は user_metadata を更新しない", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/onboarding/complete",
      body: { usagePurpose: "invalid_value" },
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
    expect(updateUserMock).not.toHaveBeenCalled();
  });
});

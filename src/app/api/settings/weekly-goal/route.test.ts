/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => {
  const userUpdate = vi.fn();
  const weeklyReviewUpsert = vi.fn();
  return {
    prisma: {
      user: { update: userUpdate },
      weeklyReview: { upsert: weeklyReviewUpsert },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          user: { update: userUpdate },
          weeklyReview: { upsert: weeklyReviewUpsert },
        }),
      ),
    },
  };
});

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { PATCH } from "./route";

const mockUser = { id: "user-1", email: "test@example.com" } as unknown as User;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
  vi.mocked(prisma.user.update).mockResolvedValue({} as never);
  vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({} as never);
});

describe("PATCH /api/settings/weekly-goal", () => {
  it("バリデーション: weeklyPomodoroGoal 未指定で 422", async () => {
    const req = createRequest({
      method: "PATCH",
      path: "/api/settings/weekly-goal",
      body: {},
    });

    const res = await PATCH(req);
    expect(res.status).toBe(422);
  });

  it("バリデーション: 範囲外（0）で 422", async () => {
    const req = createRequest({
      method: "PATCH",
      path: "/api/settings/weekly-goal",
      body: { weeklyPomodoroGoal: 0 },
    });

    const res = await PATCH(req);
    expect(res.status).toBe(422);
  });

  it("バリデーション: 範囲外（51）で 422", async () => {
    const req = createRequest({
      method: "PATCH",
      path: "/api/settings/weekly-goal",
      body: { weeklyPomodoroGoal: 51 },
    });

    const res = await PATCH(req);
    expect(res.status).toBe(422);
  });

  it("applyFrom 省略時は this_week 扱いで User と WeeklyReview を同時更新", async () => {
    const req = createRequest({
      method: "PATCH",
      path: "/api/settings/weekly-goal",
      body: { weeklyPomodoroGoal: 6 },
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: mockUser.id },
      data: { weeklyPomodoroGoal: 6 },
    });
    expect(prisma.weeklyReview.upsert).toHaveBeenCalled();
  });

  it("applyFrom=next_week では User のみ更新（WeeklyReview は触らない）", async () => {
    const req = createRequest({
      method: "PATCH",
      path: "/api/settings/weekly-goal",
      body: { weeklyPomodoroGoal: 10, applyFrom: "next_week" },
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.weeklyReview.upsert).not.toHaveBeenCalled();
  });

  it("applyFrom=this_week で $transaction 内で User と WeeklyReview を同時更新", async () => {
    const req = createRequest({
      method: "PATCH",
      path: "/api/settings/weekly-goal",
      body: { weeklyPomodoroGoal: 8, applyFrom: "this_week" },
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: mockUser.id },
      data: { weeklyPomodoroGoal: 8 },
    });
    expect(prisma.weeklyReview.upsert).toHaveBeenCalled();
    const upsertArgs = vi.mocked(prisma.weeklyReview.upsert).mock.calls[0]![0]! as any;
    expect(upsertArgs.create.goalSnapshot).toBe(8);
    expect(upsertArgs.update.goalSnapshot).toBe(8);
  });
});

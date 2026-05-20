/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    weeklyReview: {
      upsert: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { PATCH } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" } as unknown as User;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
});

// ─── PATCH /api/weekly-reviews ───

describe("PATCH /api/weekly-reviews", () => {
  const basePath = "/api/weekly-reviews";
  const weekStartDate = "2026-05-18";

  describe("nextActions（JSON配列）", () => {
    it("nextActions を JSON 文字列化して nextAction カラムに保存する", async () => {
      const nextActions = [
        {
          text: "確定申告",
          goalId: "123e4567-e89b-12d3-a456-426614174000",
          targetValue: 3,
          targetUnit: "pomo",
          direction: "min",
          adopted: true,
          source: "auto",
        },
      ];

      vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({
        id: "review-1",
        userId: mockUser.id,
        weekStartDate: new Date(`${weekStartDate}T00:00:00.000Z`),
        completedTaskCount: 0,
        achievement: null,
        improvement: null,
        nextAction: JSON.stringify(nextActions),
        memo: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: { weekStartDate, nextActions },
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.nextAction).toBe(JSON.stringify(nextActions));

      const upsertCall = vi.mocked(prisma.weeklyReview.upsert).mock.calls[0]?.[0] as any;
      expect(upsertCall.update.nextAction).toBe(JSON.stringify(nextActions));
    });

    it("nextActions が null の場合は nextAction に null を保存する", async () => {
      vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({
        id: "review-1",
        userId: mockUser.id,
        weekStartDate: new Date(`${weekStartDate}T00:00:00.000Z`),
        completedTaskCount: 0,
        achievement: null,
        improvement: null,
        nextAction: null,
        memo: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: { weekStartDate, nextActions: null },
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.nextAction).toBeNull();

      const upsertCall = vi.mocked(prisma.weeklyReview.upsert).mock.calls[0]?.[0] as any;
      expect(upsertCall.update.nextAction).toBeNull();
    });

    it("nextActions のバリデーションエラーで 422 を返す", async () => {
      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: {
          weekStartDate,
          nextActions: [{ text: "", goalId: "invalid", adopted: true, source: "auto" }],
        },
      });

      const res = await PATCH(req);
      expect(res.status).toBe(422);
    });
  });

  describe("memo", () => {
    it("memo を保存できる", async () => {
      const memo = "今週は集中できた";

      vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({
        id: "review-1",
        userId: mockUser.id,
        weekStartDate: new Date(`${weekStartDate}T00:00:00.000Z`),
        completedTaskCount: 0,
        achievement: null,
        improvement: null,
        nextAction: null,
        memo,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: { weekStartDate, memo },
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.memo).toBe(memo);

      const upsertCall = vi.mocked(prisma.weeklyReview.upsert).mock.calls[0]?.[0] as any;
      expect(upsertCall.update.memo).toBe(memo);
    });

    it("memo が 2000文字を超えると 422 を返す", async () => {
      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: { weekStartDate, memo: "a".repeat(2001) },
      });

      const res = await PATCH(req);
      expect(res.status).toBe(422);
    });
  });

  describe("旧形式（後方互換）", () => {
    it("nextAction（プレーンテキスト）をそのまま保存できる", async () => {
      const nextAction = "火・木の午後を確定申告に固定する";

      vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({
        id: "review-1",
        userId: mockUser.id,
        weekStartDate: new Date(`${weekStartDate}T00:00:00.000Z`),
        completedTaskCount: 0,
        achievement: null,
        improvement: null,
        nextAction,
        memo: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: { weekStartDate, nextAction },
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.nextAction).toBe(nextAction);
    });
  });

  describe("認証エラー", () => {
    it("未認証の場合 401 を返す", async () => {
      const { AppError } = await import("@lib/errors");
      vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

      const req = createRequest({
        method: "PATCH",
        path: basePath,
        body: { weekStartDate },
      });

      const res = await PATCH(req);
      expect(res.status).toBe(401);
    });
  });
});

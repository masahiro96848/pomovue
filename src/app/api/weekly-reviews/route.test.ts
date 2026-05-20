/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    weeklyReview: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { GET } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" } as unknown as User;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
});

// ─── GET /api/weekly-reviews — prevActions ───

describe("GET /api/weekly-reviews — prevActions", () => {
  const basePath = "/api/weekly-reviews";

  /** 最低限のモック設定（TimeEntry あり + 対象週データなし） */
  function setupMinimalMocks(): void {
    vi.mocked(prisma.timeEntry.findFirst).mockResolvedValue({
      startedAt: new Date("2026-04-01T00:00:00.000Z"),
    } as any);
    vi.mocked(prisma.timeEntry.findMany).mockResolvedValue([]);
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);
  }

  it("過去4週分の nextAction（JSON）を prevActions として返す", async () => {
    setupMinimalMocks();

    const prevReviewData = [
      {
        weekStartDate: new Date("2026-05-11T00:00:00.000Z"),
        nextAction: JSON.stringify([
          {
            text: "確定申告",
            goalId: "123e4567-e89b-12d3-a456-426614174000",
            targetValue: 3,
            targetUnit: "pomo",
            direction: "min",
            adopted: true,
            source: "auto",
          },
        ]),
      },
      {
        weekStartDate: new Date("2026-05-04T00:00:00.000Z"),
        nextAction: JSON.stringify([
          {
            text: "英語学習",
            goalId: null,
            targetValue: null,
            targetUnit: null,
            direction: null,
            adopted: true,
            source: "manual",
          },
        ]),
      },
    ];

    vi.mocked(prisma.weeklyReview.findMany).mockResolvedValue(prevReviewData as any);

    const req = createRequest({ method: "GET", path: `${basePath}?start=2026-05-18` });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.prevActions).toHaveLength(2);
    expect(json.data.prevActions[0].weekStartDate).toBe("2026-05-11");
    expect(json.data.prevActions[0].actions).toHaveLength(1);
    expect(json.data.prevActions[0].actions[0].text).toBe("確定申告");
    expect(json.data.prevActions[1].weekStartDate).toBe("2026-05-04");
  });

  it("既存のプレーンテキストデータはスキップされる", async () => {
    setupMinimalMocks();

    vi.mocked(prisma.weeklyReview.findMany).mockResolvedValue([
      {
        weekStartDate: new Date("2026-05-11T00:00:00.000Z"),
        nextAction: "火・木の午後を確定申告に固定する",
      },
    ] as any);

    const req = createRequest({ method: "GET", path: `${basePath}?start=2026-05-18` });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.prevActions).toHaveLength(0);
  });

  it("nextAction が null の週はクエリ結果に含まれない", async () => {
    setupMinimalMocks();

    vi.mocked(prisma.weeklyReview.findMany).mockResolvedValue([]);

    const req = createRequest({ method: "GET", path: `${basePath}?start=2026-05-18` });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.prevActions).toHaveLength(0);
  });

  it("TimeEntry がない場合は prevActions を含まないレスポンスを返す", async () => {
    vi.mocked(prisma.timeEntry.findFirst).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: basePath });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.review).toBeNull();
    expect(json.data.prevActions).toBeUndefined();
  });

  it("findMany に正しい日付範囲が渡される", async () => {
    setupMinimalMocks();
    vi.mocked(prisma.weeklyReview.findMany).mockResolvedValue([]);

    const req = createRequest({ method: "GET", path: `${basePath}?start=2026-05-18` });
    await GET(req);

    const findManyCall = vi.mocked(prisma.weeklyReview.findMany).mock.calls[0]?.[0] as any;
    const where = findManyCall.where;

    // 4週前 = 2026-04-20, 対象週 = 2026-05-18
    expect(where.weekStartDate.gte).toEqual(new Date("2026-04-20T00:00:00.000Z"));
    expect(where.weekStartDate.lt).toEqual(new Date("2026-05-18T00:00:00.000Z"));
  });
});

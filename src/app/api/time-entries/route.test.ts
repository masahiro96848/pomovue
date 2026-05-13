/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    task: {
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import { GET } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser as any,
    supabase: {} as any,
  });
  vi.mocked(prisma.timeEntry.findMany).mockResolvedValue([]);
});

// ─── タイムゾーン対応の日付フィルタ ───

describe("GET /api/time-entries — タイムゾーン対応", () => {
  it("tzOffset なしの場合 UTC でフィルタされる", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?date=2026-05-13&sessionType=pomodoro",
    });

    await GET(req);

    const where = vi.mocked(prisma.timeEntry.findMany).mock.calls[0]![0]!.where as any;
    const { gte, lte } = where.startedAt;

    // UTC 00:00 〜 23:59
    expect(gte.toISOString()).toBe("2026-05-13T00:00:00.000Z");
    expect(lte.toISOString()).toBe("2026-05-13T23:59:59.999Z");
  });

  it("tzOffset=-540（JST）の場合 JST の日付範囲に変換される", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?date=2026-05-13&sessionType=pomodoro&tzOffset=-540",
    });

    await GET(req);

    const where = vi.mocked(prisma.timeEntry.findMany).mock.calls[0]![0]!.where as any;
    const { gte, lte } = where.startedAt;

    // JST 00:00 = UTC 前日 15:00、JST 23:59:59.999 = UTC 14:59:59.999
    expect(gte.toISOString()).toBe("2026-05-12T15:00:00.000Z");
    expect(lte.toISOString()).toBe("2026-05-13T14:59:59.999Z");
  });

  it("startDate/endDate + tzOffset=-540 で正しい範囲に変換される", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?startDate=2026-05-12&endDate=2026-05-18&tzOffset=-540",
    });

    await GET(req);

    const where = vi.mocked(prisma.timeEntry.findMany).mock.calls[0]![0]!.where as any;
    const { gte, lte } = where.startedAt;

    // 月曜 JST 00:00 = UTC 前日 15:00
    expect(gte.toISOString()).toBe("2026-05-11T15:00:00.000Z");
    // 日曜 JST 23:59:59.999 = UTC 14:59:59.999
    expect(lte.toISOString()).toBe("2026-05-18T14:59:59.999Z");
  });

  it("tzOffset=0 の場合 UTC と同じ", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?date=2026-05-13&tzOffset=0",
    });

    await GET(req);

    const where = vi.mocked(prisma.timeEntry.findMany).mock.calls[0]![0]!.where as any;
    const { gte, lte } = where.startedAt;

    expect(gte.toISOString()).toBe("2026-05-13T00:00:00.000Z");
    expect(lte.toISOString()).toBe("2026-05-13T23:59:59.999Z");
  });
});

// ─── フィルタパラメータ ───

describe("GET /api/time-entries — フィルタ", () => {
  it("sessionType でフィルタされる", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?sessionType=pomodoro",
    });

    await GET(req);

    const where = vi.mocked(prisma.timeEntry.findMany).mock.calls[0]![0]!.where as any;
    expect(where.sessionType).toBe("pomodoro");
  });

  it("completed=true でフィルタされる", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?completed=true",
    });

    await GET(req);

    const where = vi.mocked(prisma.timeEntry.findMany).mock.calls[0]![0]!.where as any;
    expect(where.completed).toBe(true);
  });

  it("不正な sessionType は 422 を返す", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?sessionType=invalid",
    });

    const res = await GET(req);
    expect(res.status).toBe(422);
  });

  it("不正な date 形式は 422 を返す", async () => {
    const req = createRequest({
      method: "GET",
      path: "/api/time-entries?date=not-a-date",
    });

    const res = await GET(req);
    expect(res.status).toBe(422);
  });
});

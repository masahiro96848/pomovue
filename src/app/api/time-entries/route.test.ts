/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");
vi.mock("@lib/weekly-review-snapshot", () => ({
  ensureWeeklyReviewSnapshot: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/generated/prisma/internal/prismaNamespace", () => {
  class PrismaClientKnownRequestError extends Error {
    code: string;
    constructor(message: string, { code, clientVersion }: { code: string; clientVersion: string }) {
      super(message);
      this.code = code;
      void clientVersion;
    }
  }
  return { PrismaClientKnownRequestError };
});

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    task: {
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";
import { AppError } from "@lib/errors";

import { createRequest } from "@test/utils/create-request";

import type { CreateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

import type { Task, TimeEntry } from "@/generated/prisma/client";
import { PrismaClientKnownRequestError } from "@/generated/prisma/internal/prismaNamespace";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { GET, POST } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" } as unknown as User;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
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

// ─── POST ───

describe("POST /api/time-entries", () => {
  const validBody: CreateTimeEntryInput = {
    taskId: "550e8400-e29b-41d4-a716-446655440000",
    startedAt: "2026-05-15T10:00:00.000Z",
    endedAt: "2026-05-15T10:25:00.000Z",
    durationMinutes: 25,
    focusLevel: "high",
    sessionType: "pomodoro",
    completed: true,
  };

  const mockTask: Task = {
    id: validBody.taskId,
    userId: mockUser.id,
    goalId: null,
    milestoneId: null,
    title: "テストタスク",
    description: null,
    status: "todo",
    priority: null,
    scheduledDate: null,
    scheduledStartTime: null,
    scheduledEndTime: null,
    estimatedPomodoros: null,
    addedToTodayAt: null,
    completedAt: null,
    createdAt: new Date("2026-05-15T00:00:00.000Z"),
    updatedAt: new Date("2026-05-15T00:00:00.000Z"),
  };

  const mockEntry: TimeEntry = {
    id: "entry-1",
    userId: mockUser.id,
    taskId: validBody.taskId,
    startedAt: new Date(validBody.startedAt),
    endedAt: new Date(validBody.endedAt),
    durationMinutes: validBody.durationMinutes,
    focusLevel: "high",
    sessionType: "pomodoro",
    completed: true,
    interruptionReason: null,
    createdAt: new Date("2026-05-15T10:00:00.000Z"),
    updatedAt: new Date("2026-05-15T10:25:00.000Z"),
  };

  it("正常に TimeEntry を作成し 201 を返す", async () => {
    vi.mocked(prisma.task.findUnique).mockResolvedValue(mockTask);
    vi.mocked(prisma.timeEntry.create).mockResolvedValue(mockEntry);

    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: validBody,
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data).toEqual(JSON.parse(JSON.stringify(mockEntry)));
    expect(prisma.timeEntry.create).toHaveBeenCalledOnce();
  });

  it("バリデーションエラー時に 422 を返す（必須フィールド欠落）", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: { taskId: "not-a-uuid" },
    });

    const res = await POST(req);

    expect(res.status).toBe(422);
  });

  it("startedAt >= endedAt の場合 422 を返す", async () => {
    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: {
        ...validBody,
        startedAt: "2026-05-15T10:30:00.000Z",
        endedAt: "2026-05-15T10:00:00.000Z",
      },
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.error.message).toBe("開始日時は終了日時より前である必要があります");
  });

  it("タスクが存在しない場合 404 を返す", async () => {
    vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: validBody,
    });

    const res = await POST(req);

    expect(res.status).toBe(404);
  });

  it("ユニーク制約違反（P2002）で既存レコードを返す（status 200）", async () => {
    vi.mocked(prisma.task.findUnique).mockResolvedValue(mockTask);
    vi.mocked(prisma.timeEntry.create).mockRejectedValue(
      new PrismaClientKnownRequestError("Unique constraint", {
        code: "P2002",
        clientVersion: "0.0.0",
      }),
    );
    vi.mocked(prisma.timeEntry.findFirst).mockResolvedValue(mockEntry);

    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: validBody,
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toEqual(JSON.parse(JSON.stringify(mockEntry)));
  });

  it("認証エラー時にエラーレスポンスを返す", async () => {
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: validBody,
    });

    const res = await POST(req);

    expect(res.status).toBe(401);
  });

  it("他ユーザーのタスクに対する TimeEntry 作成は 404 を返す", async () => {
    // findUnique は userId でフィルタするため、他ユーザーのタスクは見つからない
    vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "POST",
      path: "/api/time-entries",
      body: validBody,
    });

    const res = await POST(req);

    expect(res.status).toBe(404);
    expect(prisma.timeEntry.create).not.toHaveBeenCalled();
  });
});

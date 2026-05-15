import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    task: {
      findUnique: vi.fn(),
    },
    pomodoroSchedule: {
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";
import { AppError } from "@lib/errors";

import { createRequest } from "@test/utils/create-request";

import type { CreatePomodoroScheduleInput } from "@external/dto/pomodoro-schedule/pomodoro-schedule.dto";

import type { PomodoroSchedule, Task } from "@/generated/prisma/client";
import type { Prisma } from "@/generated/prisma/internal/prismaNamespace";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { DELETE, POST } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" } as unknown as User;

const validBody: CreatePomodoroScheduleInput = {
  taskId: "123e4567-e89b-12d3-a456-426614174000",
  notifyAt: "2026-05-15T10:00:00.000Z",
  sessionStart: "2026-05-15T09:30:00.000Z",
  fcmTokenId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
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

const mockSchedule: PomodoroSchedule = {
  id: "schedule-001",
  userId: mockUser.id,
  taskId: validBody.taskId,
  notifyAt: new Date(validBody.notifyAt),
  sessionStart: new Date(validBody.sessionStart),
  fcmTokenId: validBody.fcmTokenId,
  notified: false,
  createdAt: new Date("2026-05-15T00:00:00.000Z"),
};

const mockBatchPayload: Prisma.BatchPayload = { count: 0 };

function createPostRequest(body: Record<string, unknown>): Request {
  return createRequest({ method: "POST", path: "/api/pomodoro-schedules", body });
}

function createDeleteRequest(): Request {
  return createRequest({ method: "DELETE", path: "/api/pomodoro-schedules" });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
  vi.mocked(prisma.task.findUnique).mockResolvedValue(mockTask);
  vi.mocked(prisma.pomodoroSchedule.create).mockResolvedValue(mockSchedule);
  vi.mocked(prisma.pomodoroSchedule.deleteMany).mockResolvedValue(mockBatchPayload);
});

describe("POST /api/pomodoro-schedules", () => {
  it("正常にスケジュールを作成し201を返す", async () => {
    const req = createPostRequest(validBody);
    const res = await POST(req);

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data).toEqual(expect.objectContaining({ id: "schedule-001" }));
  });

  it("既存の未通知スケジュールを削除してから作成する", async () => {
    const req = createPostRequest(validBody);
    await POST(req);

    expect(vi.mocked(prisma.pomodoroSchedule.deleteMany)).toHaveBeenCalledWith({
      where: { userId: mockUser.id, notified: false },
    });
    expect(vi.mocked(prisma.pomodoroSchedule.create)).toHaveBeenCalledTimes(1);

    const deleteManyOrder = vi.mocked(prisma.pomodoroSchedule.deleteMany).mock
      .invocationCallOrder[0];
    const createOrder = vi.mocked(prisma.pomodoroSchedule.create).mock.invocationCallOrder[0];
    expect(deleteManyOrder).toBeLessThan(createOrder!);
  });

  it("バリデーションエラー時に422を返す", async () => {
    const req = createPostRequest({ taskId: "not-a-uuid" });
    const res = await POST(req);

    expect(res.status).toBe(422);
  });

  it("タスクが存在しない場合404を返す", async () => {
    vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

    const req = createPostRequest(validBody);
    const res = await POST(req);

    expect(res.status).toBe(404);
  });

  it("認証エラー時にエラーレスポンスを返す", async () => {
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const req = createPostRequest(validBody);
    const res = await POST(req);

    expect(res.status).toBe(401);
  });

  it("fcmTokenIdがnullでも正常に作成される", async () => {
    const body = { ...validBody, fcmTokenId: null };
    const req = createPostRequest(body);
    const res = await POST(req);

    expect(res.status).toBe(201);
    expect(vi.mocked(prisma.pomodoroSchedule.create)).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fcmTokenId: null }),
      }),
    );
  });
});

describe("DELETE /api/pomodoro-schedules", () => {
  it("ユーザーの未通知スケジュールを全削除し200を返す", async () => {
    vi.mocked(prisma.pomodoroSchedule.deleteMany).mockResolvedValue({ count: 3 });

    const req = createDeleteRequest();
    const res = await DELETE(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toEqual({ deleted: true });
    expect(vi.mocked(prisma.pomodoroSchedule.deleteMany)).toHaveBeenCalledWith({
      where: { userId: mockUser.id, notified: false },
    });
  });

  it("認証エラー時にエラーレスポンスを返す", async () => {
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const req = createDeleteRequest();
    const res = await DELETE(req);

    expect(res.status).toBe(401);
  });

  it("削除対象がなくても正常に200を返す", async () => {
    vi.mocked(prisma.pomodoroSchedule.deleteMany).mockResolvedValue({ count: 0 });

    const req = createDeleteRequest();
    const res = await DELETE(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toEqual({ deleted: true });
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    task: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";

import { createRequest } from "@test/utils/create-request";

import { PATCH } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" };
const TASK_ID = "task-456";

const mockExistingTask = {
  id: TASK_ID,
  userId: mockUser.id,
  title: "既存タスク",
  goalId: "goal-789",
  priority: "high",
  status: "todo",
  completedAt: null,
  scheduledStartTime: null,
  scheduledEndTime: null,
};

function createPatchRequest(body: Record<string, unknown>): Request {
  return createRequest({ method: "PATCH", path: `/api/tasks/${TASK_ID}`, body });
}

function createRouteParams(): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id: TASK_ID }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser as any,
    supabase: {} as any,
  });
  vi.mocked(prisma.task.findUnique).mockResolvedValue(mockExistingTask as any);
  vi.mocked(prisma.task.update).mockResolvedValue(mockExistingTask as any);
});

describe("PATCH /api/tasks/[id]", () => {
  describe("goalIdの更新", () => {
    it("goalIdをUUIDに更新するとDBに反映される", async () => {
      const newGoalId = "123e4567-e89b-12d3-a456-426614174000";
      const req = createPatchRequest({ goalId: newGoalId });

      await PATCH(req, createRouteParams());

      const updateCall = vi.mocked(prisma.task.update).mock.calls[0]![0] as any;
      expect(updateCall.data.goalId).toBe(newGoalId);
    });

    it("goalIdを空文字列で送信すると既存ゴールがクリアされる", async () => {
      const req = createPatchRequest({ goalId: "" });

      await PATCH(req, createRouteParams());

      const updateCall = vi.mocked(prisma.task.update).mock.calls[0]![0] as any;
      expect(updateCall.data.goalId).toBeNull();
    });
  });

  describe("priorityの更新", () => {
    it("priorityを'high'に設定するとDBに反映される", async () => {
      vi.mocked(prisma.task.findUnique).mockResolvedValue({
        ...mockExistingTask,
        priority: null,
      } as any);

      const req = createPatchRequest({ priority: "high" });

      await PATCH(req, createRouteParams());

      const updateCall = vi.mocked(prisma.task.update).mock.calls[0]![0] as any;
      expect(updateCall.data.priority).toBe("high");
    });

    it("priorityを空文字列で送信すると重要フラグが解除される", async () => {
      const req = createPatchRequest({ priority: "" });

      await PATCH(req, createRouteParams());

      const updateCall = vi.mocked(prisma.task.update).mock.calls[0]![0] as any;
      expect(updateCall.data.priority).toBeNull();
    });
  });

  describe("ステータス変更とcompletedAt", () => {
    it("statusをdoneに変更するとcompletedAtが設定される", async () => {
      const req = createPatchRequest({ status: "done" });

      await PATCH(req, createRouteParams());

      const updateCall = vi.mocked(prisma.task.update).mock.calls[0]![0] as any;
      expect(updateCall.data.status).toBe("done");
      expect(updateCall.data.completedAt).toBeInstanceOf(Date);
    });

    it("statusをtodoに戻すとcompletedAtがnullになる", async () => {
      vi.mocked(prisma.task.findUnique).mockResolvedValue({
        ...mockExistingTask,
        status: "done",
        completedAt: new Date(),
      } as any);

      const req = createPatchRequest({ status: "todo" });

      await PATCH(req, createRouteParams());

      const updateCall = vi.mocked(prisma.task.update).mock.calls[0]![0] as any;
      expect(updateCall.data.status).toBe("todo");
      expect(updateCall.data.completedAt).toBeNull();
    });
  });

  describe("エラー処理", () => {
    it("存在しないタスクは404を返す", async () => {
      vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

      const req = createPatchRequest({ title: "Updated" });
      const res = await PATCH(req, createRouteParams());

      expect(res.status).toBe(404);
    });

    it("バリデーションエラーは422を返す", async () => {
      const req = createPatchRequest({ status: "invalid_status" });
      const res = await PATCH(req, createRouteParams());

      expect(res.status).toBe(422);
    });
  });
});

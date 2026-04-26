import { prisma } from "@external/client/db/prisma";

import { DELETE, GET, PATCH } from "@/app/api/v1/tasks/[id]/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { Task } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    task: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const testTask: Task = {
  id: "task-1",
  userId: "user-1",
  goalId: "goal-1",
  milestoneId: null,
  title: "単語帳を作成する",
  description: null,
  status: "todo",
  priority: null,
  category: null,
  deadline: null,
  scheduledDate: null,
  scheduledStartTime: null,
  scheduledEndTime: null,
  estimatedPomodoros: null,
  addedToTodayAt: null,
  completedAt: null,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

const routeParams = { params: Promise.resolve({ id: "task-1" }) };

describe("GET /api/v1/tasks/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("タスク詳細を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(testTask);

    const req = createRequest({ method: "GET", path: "/api/v1/tasks/task-1" });
    const res = await GET(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.title).toBe("単語帳を作成する");
  });

  it("タスクが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: "/api/v1/tasks/task-999" });
    const res = await GET(req, { params: Promise.resolve({ id: "task-999" }) });

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({ method: "GET", path: "/api/v1/tasks/task-1" });
    const res = await GET(req, routeParams);

    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/v1/tasks/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("タスクを更新して 200 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(testTask);
    vi.mocked(prisma.task.update).mockResolvedValue({
      ...testTask,
      title: "単語帳を作成する（更新）",
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/tasks/task-1",
      body: { title: "単語帳を作成する（更新）" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.title).toBe("単語帳を作成する（更新）");
  });

  it("ステータスを done に変更すると completedAt が設定される", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(testTask);
    vi.mocked(prisma.task.update).mockResolvedValue({
      ...testTask,
      status: "done",
      completedAt: new Date(),
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/tasks/task-1",
      body: { status: "done" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.status).toBe("done");
    expect(prisma.task.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ completedAt: expect.any(Date) }),
      }),
    );
  });

  it("done から todo に戻すと completedAt が null になる", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    const doneTask = { ...testTask, status: "done" as const, completedAt: new Date() };
    vi.mocked(prisma.task.findUnique).mockResolvedValue(doneTask);
    vi.mocked(prisma.task.update).mockResolvedValue({
      ...testTask,
      status: "todo",
      completedAt: null,
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/tasks/task-1",
      body: { status: "todo" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.status).toBe("todo");
    expect(prisma.task.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ completedAt: null }),
      }),
    );
  });

  it("タスクが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/tasks/task-999",
      body: { title: "テスト" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: "task-999" }) });

    expect(res.status).toBe(404);
  });

  it("バリデーションエラーの場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(testTask);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/tasks/task-1",
      body: { status: "invalid_status" },
    });
    const res = await PATCH(req, routeParams);

    expect(res.status).toBe(422);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/tasks/task-1",
      body: { title: "テスト" },
    });
    const res = await PATCH(req, routeParams);

    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/v1/tasks/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("タスクを削除して 200 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(testTask);
    vi.mocked(prisma.task.delete).mockResolvedValue(testTask);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/tasks/task-1",
    });
    const res = await DELETE(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.message).toBe("タスクを削除しました");
  });

  it("タスクが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.task.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/tasks/task-999",
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: "task-999" }) });

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/tasks/task-1",
    });
    const res = await DELETE(req, routeParams);

    expect(res.status).toBe(401);
  });
});

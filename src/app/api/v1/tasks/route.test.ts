import { prisma } from "@external/client/db/prisma";

import { GET, POST } from "@/app/api/v1/tasks/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { Goal, Task } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    goal: {
      findUnique: vi.fn(),
    },
    task: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  },
}));

const GOAL_ID = "00000000-0000-4000-a000-000000000001";
const USER_ID = "00000000-0000-4000-a000-000000000010";

const testGoal: Goal = {
  id: GOAL_ID,
  userId: USER_ID,
  name: "英語学習",
  description: "TOEIC 900点を目指す",
  color: "#3b82f6",
  status: "active",
  startDate: new Date("2026-01-01"),
  endDate: new Date("2026-12-31"),
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

const testTask: Task = {
  id: "task-1",
  userId: USER_ID,
  goalId: GOAL_ID,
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

describe("GET /api/v1/tasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("タスク一覧を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.task.findMany).mockResolvedValue([testTask]);

    const req = createRequest({ method: "GET", path: `/api/v1/tasks?goalId=${GOAL_ID}` });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toHaveLength(1);
    expect(json.data[0].title).toBe("単語帳を作成する");
  });

  it("goalId がない場合は全タスクを返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.task.findMany).mockResolvedValue([testTask]);

    const req = createRequest({ method: "GET", path: "/api/v1/tasks" });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toHaveLength(1);
  });

  it("ゴールが存在しない場合 404 を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "GET",
      path: "/api/v1/tasks?goalId=00000000-0000-4000-a000-000000000999",
    });
    const res = await GET(req);

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({ method: "GET", path: `/api/v1/tasks?goalId=${GOAL_ID}` });
    const res = await GET(req);

    expect(res.status).toBe(401);
  });
});

describe("POST /api/v1/tasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("タスクを作成して 201 を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.task.create).mockResolvedValue(testTask);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/tasks",
      body: { goalId: GOAL_ID, title: "単語帳を作成する" },
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.title).toBe("単語帳を作成する");
  });

  it("タイトルが空の場合 422 を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/tasks",
      body: { goalId: GOAL_ID, title: "" },
    });
    const res = await POST(req);

    expect(res.status).toBe(422);
  });

  it("goalId がなくてもタスクを作成できる", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.task.create).mockResolvedValue({ ...testTask, goalId: null });

    const req = createRequest({
      method: "POST",
      path: "/api/v1/tasks",
      body: { title: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(201);
  });

  it("ゴールが存在しない場合 404 を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/tasks",
      body: { goalId: "00000000-0000-4000-a000-000000000999", title: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/tasks",
      body: { goalId: GOAL_ID, title: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(401);
  });
});

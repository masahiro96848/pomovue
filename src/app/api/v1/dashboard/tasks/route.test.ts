import { prisma } from "@external/client/db/prisma";

import { GET } from "@/app/api/v1/dashboard/tasks/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    task: {
      findMany: vi.fn(),
    },
  },
}));

const USER_ID = "00000000-0000-4000-a000-000000000010";

const testTask = {
  id: "task-1",
  userId: USER_ID,
  goalId: "goal-1",
  milestoneId: null,
  title: "ダッシュボードタスク",
  description: null,
  status: "todo" as const,
  priority: null,
  category: null,
  deadline: null,
  scheduledDate: new Date("2026-04-20"),
  scheduledStartTime: null,
  scheduledEndTime: null,
  estimatedPomodoros: null,
  addedToTodayAt: null,
  completedAt: null,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  goal: { id: "goal-1", name: "英語学習", color: "#3b82f6" },
  _count: { timeEntries: 2 },
};

describe("GET /api/v1/dashboard/tasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ダッシュボード用タスクを返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });
    vi.mocked(prisma.task.findMany).mockResolvedValue([testTask]);

    const req = createRequest({
      method: "GET",
      path: "/api/v1/dashboard/tasks?weekStart=2026-04-20&weekEnd=2026-04-26&today=2026-04-24",
    });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toHaveLength(1);
    expect(json.data[0].title).toBe("ダッシュボードタスク");
    expect(json.data[0].goal.name).toBe("英語学習");
    expect(json.data[0].pomodoroCount).toBe(2);
  });

  it("必須パラメータがない場合 422 を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });

    const req = createRequest({
      method: "GET",
      path: "/api/v1/dashboard/tasks",
    });
    const res = await GET(req);

    expect(res.status).toBe(422);
  });

  it("weekStart のみの場合 422 を返す", async () => {
    mockAuth({ id: USER_ID, email: "test@example.com" });

    const req = createRequest({
      method: "GET",
      path: "/api/v1/dashboard/tasks?weekStart=2026-04-20",
    });
    const res = await GET(req);

    expect(res.status).toBe(422);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "GET",
      path: "/api/v1/dashboard/tasks?weekStart=2026-04-20&weekEnd=2026-04-26&today=2026-04-24",
    });
    const res = await GET(req);

    expect(res.status).toBe(401);
  });
});

import { prisma } from "@external/client/db/prisma";

import { DELETE, GET, PATCH } from "@/app/api/v1/goals/[id]/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { Goal } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    goal: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const testGoal: Goal = {
  id: "goal-1",
  userId: "user-1",
  name: "英語学習",
  description: "TOEIC 900点を目指す",
  color: "#3b82f6",
  status: "active",
  startDate: new Date("2026-01-01"),
  endDate: new Date("2026-12-31"),
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

const routeParams = { params: Promise.resolve({ id: "goal-1" }) };

describe("GET /api/v1/goals/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ゴール詳細を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);

    const req = createRequest({ method: "GET", path: "/api/v1/goals/goal-1" });
    const res = await GET(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.name).toBe("英語学習");
  });

  it("存在しないゴールの場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: "/api/v1/goals/goal-999" });
    const res = await GET(req, { params: Promise.resolve({ id: "goal-999" }) });

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({ method: "GET", path: "/api/v1/goals/goal-1" });
    const res = await GET(req, routeParams);

    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/v1/goals/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ゴールを更新して 200 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.goal.update).mockResolvedValue({
      ...testGoal,
      name: "英語学習（更新）",
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/goals/goal-1",
      body: { name: "英語学習（更新）" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.name).toBe("英語学習（更新）");
  });

  it("ステータスを更新できる", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.goal.update).mockResolvedValue({
      ...testGoal,
      status: "completed",
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/goals/goal-1",
      body: { status: "completed" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.status).toBe("completed");
  });

  it("存在しないゴールの場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/goals/goal-999",
      body: { name: "テスト" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: "goal-999" }) });

    expect(res.status).toBe(404);
  });

  it("バリデーションエラーの場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/goals/goal-1",
      body: { status: "invalid_status" },
    });
    const res = await PATCH(req, routeParams);

    expect(res.status).toBe(422);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/goals/goal-1",
      body: { name: "テスト" },
    });
    const res = await PATCH(req, routeParams);

    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/v1/goals/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ゴールを削除して 200 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.goal.delete).mockResolvedValue(testGoal);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/goals/goal-1",
    });
    const res = await DELETE(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.message).toBe("ゴールを削除しました");
  });

  it("存在しないゴールの場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/goals/goal-999",
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: "goal-999" }) });

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/goals/goal-1",
    });
    const res = await DELETE(req, routeParams);

    expect(res.status).toBe(401);
  });
});

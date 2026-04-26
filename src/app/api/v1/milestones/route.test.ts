import { prisma } from "@external/client/db/prisma";

import { GET, POST } from "@/app/api/v1/milestones/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { Goal, Milestone } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    goal: {
      findUnique: vi.fn(),
    },
    milestone: {
      findMany: vi.fn(),
      create: vi.fn(),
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

const testMilestone: Milestone = {
  id: "ms-1",
  goalId: "goal-1",
  title: "基礎文法マスター",
  description: "基礎文法を完了する",
  status: "open",
  startDate: new Date("2026-01-01"),
  endDate: new Date("2026-03-31"),
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

describe("GET /api/v1/milestones", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("マイルストーン一覧を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.milestone.findMany).mockResolvedValue([testMilestone]);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones?goalId=goal-1" });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toHaveLength(1);
    expect(json.data[0].title).toBe("基礎文法マスター");
  });

  it("goalId がない場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });

    const req = createRequest({ method: "GET", path: "/api/v1/milestones" });
    const res = await GET(req);

    expect(res.status).toBe(422);
  });

  it("ゴールが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones?goalId=goal-999" });
    const res = await GET(req);

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones?goalId=goal-1" });
    const res = await GET(req);

    expect(res.status).toBe(401);
  });
});

describe("POST /api/v1/milestones", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("マイルストーンを作成して 201 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);
    vi.mocked(prisma.milestone.create).mockResolvedValue(testMilestone);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/milestones",
      body: { goalId: "goal-1", title: "基礎文法マスター", description: "基礎文法を完了する" },
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.title).toBe("基礎文法マスター");
  });

  it("タイトルが空の場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(testGoal);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/milestones",
      body: { goalId: "goal-1", title: "" },
    });
    const res = await POST(req);

    expect(res.status).toBe(422);
  });

  it("goalId がない場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });

    const req = createRequest({
      method: "POST",
      path: "/api/v1/milestones",
      body: { title: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(422);
  });

  it("ゴールが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/milestones",
      body: { goalId: "goal-999", title: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/milestones",
      body: { goalId: "goal-1", title: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(401);
  });
});

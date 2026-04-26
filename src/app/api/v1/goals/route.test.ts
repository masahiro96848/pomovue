import { prisma } from "@external/client/db/prisma";

import { GET, POST } from "@/app/api/v1/goals/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { Goal } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    goal: {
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

describe("GET /api/v1/goals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("認証済みユーザーのゴール一覧を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findMany).mockResolvedValue([testGoal]);

    const req = createRequest({ method: "GET", path: "/api/v1/goals" });
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toHaveLength(1);
    expect(json.data[0].name).toBe("英語学習");
  });

  it("ステータスでフィルタできる", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.findMany).mockResolvedValue([testGoal]);

    const req = createRequest({ method: "GET", path: "/api/v1/goals?status=active" });
    const res = await GET(req);

    expect(res.status).toBe(200);
    expect(prisma.goal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "active" }),
      }),
    );
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({ method: "GET", path: "/api/v1/goals" });
    const res = await GET(req);

    expect(res.status).toBe(401);
  });
});

describe("POST /api/v1/goals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ゴールを作成して 201 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.goal.create).mockResolvedValue(testGoal);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/goals",
      body: { name: "英語学習", description: "TOEIC 900点を目指す", color: "#3b82f6" },
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.name).toBe("英語学習");
  });

  it("名前が空の場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });

    const req = createRequest({
      method: "POST",
      path: "/api/v1/goals",
      body: { name: "" },
    });
    const res = await POST(req);

    expect(res.status).toBe(422);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "POST",
      path: "/api/v1/goals",
      body: { name: "テスト" },
    });
    const res = await POST(req);

    expect(res.status).toBe(401);
  });
});

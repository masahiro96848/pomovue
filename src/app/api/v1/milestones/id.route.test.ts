import { prisma } from "@external/client/db/prisma";

import { DELETE, GET, PATCH } from "@/app/api/v1/milestones/[id]/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { Milestone } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    milestone: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const testMilestone: Milestone & { goal: { userId: string } } = {
  id: "ms-1",
  goalId: "goal-1",
  title: "基礎文法マスター",
  description: "基礎文法を完了する",
  status: "open",
  startDate: new Date("2026-01-01"),
  endDate: new Date("2026-03-31"),
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  goal: { userId: "user-1" },
};

const routeParams = { params: Promise.resolve({ id: "ms-1" }) };

describe("GET /api/v1/milestones/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("マイルストーン詳細を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(testMilestone);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones/ms-1" });
    const res = await GET(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.title).toBe("基礎文法マスター");
  });

  it("マイルストーンが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(null);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones/ms-999" });
    const res = await GET(req, { params: Promise.resolve({ id: "ms-999" }) });

    expect(res.status).toBe(404);
  });

  it("他ユーザーのマイルストーンの場合 404 を返す", async () => {
    mockAuth({ id: "user-2", email: "other@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(testMilestone);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones/ms-1" });
    const res = await GET(req, routeParams);

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({ method: "GET", path: "/api/v1/milestones/ms-1" });
    const res = await GET(req, routeParams);

    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/v1/milestones/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("マイルストーンを更新して 200 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(testMilestone);
    vi.mocked(prisma.milestone.update).mockResolvedValue({
      ...testMilestone,
      title: "基礎文法マスター（更新）",
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/milestones/ms-1",
      body: { title: "基礎文法マスター（更新）" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.title).toBe("基礎文法マスター（更新）");
  });

  it("ステータスを closed に変更できる", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(testMilestone);
    vi.mocked(prisma.milestone.update).mockResolvedValue({
      ...testMilestone,
      status: "closed",
    });

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/milestones/ms-1",
      body: { status: "closed" },
    });
    const res = await PATCH(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.status).toBe("closed");
  });

  it("マイルストーンが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/milestones/ms-999",
      body: { title: "テスト" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: "ms-999" }) });

    expect(res.status).toBe(404);
  });

  it("バリデーションエラーの場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(testMilestone);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/milestones/ms-1",
      body: { status: "invalid_status" },
    });
    const res = await PATCH(req, routeParams);

    expect(res.status).toBe(422);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "PATCH",
      path: "/api/v1/milestones/ms-1",
      body: { title: "テスト" },
    });
    const res = await PATCH(req, routeParams);

    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/v1/milestones/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("マイルストーンを削除して 200 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(testMilestone);
    vi.mocked(prisma.milestone.delete).mockResolvedValue(testMilestone);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/milestones/ms-1",
    });
    const res = await DELETE(req, routeParams);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.message).toBe("マイルストーンを削除しました");
  });

  it("マイルストーンが存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.milestone.findUnique).mockResolvedValue(null);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/milestones/ms-999",
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: "ms-999" }) });

    expect(res.status).toBe(404);
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "DELETE",
      path: "/api/v1/milestones/ms-1",
    });
    const res = await DELETE(req, routeParams);

    expect(res.status).toBe(401);
  });
});

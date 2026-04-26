import { prisma } from "@external/client/db/prisma";

import { API_ROUTES } from "@constants/api-routes";

import { GET, PATCH } from "@/app/api/v1/settings/profile/route";

import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import type { User } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

const testUser: User = {
  id: "user-1",
  email: "test@example.com",
  name: "テスト太郎",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

describe("GET /api/v1/settings/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("認証済みユーザーのプロフィールを返す", async () => {
    mockAuth({ id: testUser.id, email: testUser.email });
    vi.mocked(prisma.user.findUnique).mockResolvedValue(testUser);

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toEqual({
      id: "user-1",
      email: "test@example.com",
      name: "テスト太郎",
      timezone: "Asia/Tokyo",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.error.code).toBe("unauthorized");
  });

  it("ユーザーが DB に存在しない場合 404 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.error.code).toBe("not_found");
  });
});

describe("PATCH /api/v1/settings/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("プロフィールを更新して返す", async () => {
    const supabase = mockAuth({ id: testUser.id, email: testUser.email });
    vi.mocked(prisma.user.update).mockResolvedValue({
      ...testUser,
      name: "新しい名前",
    });

    const req = createRequest({
      method: "PATCH",
      path: API_ROUTES.settings.profile,
      body: { name: "新しい名前" },
    });
    const res = await PATCH(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.name).toBe("新しい名前");
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      data: { name: "新しい名前" },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { name: "新しい名前" },
    });
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "PATCH",
      path: API_ROUTES.settings.profile,
      body: { name: "テスト" },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(401);
  });

  it("名前が空の場合 422 を返す", async () => {
    mockAuth({ id: testUser.id, email: testUser.email });

    const req = createRequest({
      method: "PATCH",
      path: API_ROUTES.settings.profile,
      body: { name: "" },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(422);
  });

  it("名前が51文字の場合 422 を返す", async () => {
    mockAuth({ id: testUser.id, email: testUser.email });

    const req = createRequest({
      method: "PATCH",
      path: API_ROUTES.settings.profile,
      body: { name: "あ".repeat(51) },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(422);
  });
});

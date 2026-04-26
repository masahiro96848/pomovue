import { prisma } from "@external/client/db/prisma";

import { DELETE } from "@/app/api/v1/settings/account/route";

import { mockAuth } from "@test/utils/mock-auth";

import type { User } from "@/generated/prisma/client";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@lib/prisma", () => ({
  prisma: {
    user: {
      delete: vi.fn(),
    },
  },
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn().mockReturnValue({
    auth: {
      admin: {
        deleteUser: vi.fn().mockResolvedValue({ data: {}, error: null }),
      },
    },
  }),
}));

describe("DELETE /api/v1/settings/account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("アカウントを削除して成功メッセージを返す", async () => {
    const supabase = mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.user.delete).mockResolvedValue({} as User);

    const res = await DELETE();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.message).toBe("アカウントを削除しました");
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: "user-1" } });
    expect(supabase.auth.signOut).toHaveBeenCalled();
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const res = await DELETE();

    expect(res.status).toBe(401);
  });
});

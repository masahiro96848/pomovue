import { createRequest } from "@test/utils/create-request";
import { mockAuth } from "@test/utils/mock-auth";

import { API_ROUTES } from "@constants/api-routes";

import { PATCH } from "@/app/api/v1/settings/password/route";

vi.mock("@lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

const PATH = API_ROUTES.settings.password;

describe("PATCH /api/v1/settings/password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("パスワードを変更して成功メッセージを返す", async () => {
    const supabase = mockAuth({ id: "user-1", email: "test@example.com" });

    const req = createRequest({
      method: "PATCH",
      path: PATH,
      body: { currentPassword: "oldPassword123", newPassword: "newPassword456" },
    });
    const res = await PATCH(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.message).toBe("パスワードを変更しました");
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "oldPassword123",
    });
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      password: "newPassword456",
    });
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);

    const req = createRequest({
      method: "PATCH",
      path: PATH,
      body: { currentPassword: "oldPassword123", newPassword: "newPassword456" },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(401);
  });

  it("currentPassword が空の場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });

    const req = createRequest({
      method: "PATCH",
      path: PATH,
      body: { currentPassword: "", newPassword: "newPassword456" },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(422);
  });

  it("newPassword が8文字未満の場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });

    const req = createRequest({
      method: "PATCH",
      path: PATH,
      body: { currentPassword: "oldPassword123", newPassword: "short" },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(422);
  });

  it("現在のパスワードが間違っている場合 400 を返す", async () => {
    const supabase = mockAuth({ id: "user-1", email: "test@example.com" });
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { message: "Invalid login credentials" },
    });

    const req = createRequest({
      method: "PATCH",
      path: PATH,
      body: { currentPassword: "wrongPassword", newPassword: "newPassword456" },
    });
    const res = await PATCH(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error.message).toBe("現在のパスワードが正しくありません");
  });

  it("パスワード更新が失敗した場合 500 を返す", async () => {
    const supabase = mockAuth({ id: "user-1", email: "test@example.com" });
    supabase.auth.updateUser.mockResolvedValue({
      data: {},
      error: { message: "Update failed" },
    });

    const req = createRequest({
      method: "PATCH",
      path: PATH,
      body: { currentPassword: "oldPassword123", newPassword: "newPassword456" },
    });
    const res = await PATCH(req);

    expect(res.status).toBe(500);
  });
});

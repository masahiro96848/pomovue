import { vi } from "vitest";

import { createClient } from "@external/client/supabase/server";

type MockUser = { id: string; email: string } | null;

/**
 * Supabase 認証のモックを設定する。
 * 返り値の mockSupabase を使って auth メソッドの呼び出しを検証できる。
 */
export function mockAuth(user: MockUser) {
  const mockSupabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
      updateUser: vi.fn().mockResolvedValue({ error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- テスト用の部分モック
  vi.mocked(createClient).mockResolvedValue(mockSupabase as any);
  return mockSupabase;
}

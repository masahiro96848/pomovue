import { authClient } from "./client";

export type AppSession = typeof authClient.$Infer.Session;
export type AppUser = AppSession["user"];

// loader / AuthProvider 共用: 現在のセッションを取得する（未認証は null）。
// httpOnly Cookie は JS から読めないため、認証状態は必ず session 取得経由で判定する。
export const fetchSession = async (): Promise<AppSession | null> => {
  const { data } = await authClient.getSession();
  return data;
};

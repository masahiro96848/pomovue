import { useNavigate } from "react-router";

import { authClient } from "@external/auth/client";

import { AuthContext } from "./AuthContext";

import type { ReactNode } from "react";

// Better Auth のセッションを購読し Context で配信する。
// httpOnly Cookie は JS から読めないため useSession（= GET /api/auth/get-session）で認証状態を判定する。
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { data, isPending } = authClient.useSession();
  const navigate = useNavigate();

  const signOut = async (): Promise<void> => {
    await authClient.signOut();
    navigate("/login");
  };

  return (
    <AuthContext.Provider value={{ user: data?.user ?? null, isPending, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

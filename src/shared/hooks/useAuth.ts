import { useContext } from "react";

import { AuthContext } from "@shared/providers/AuthContext";

import type { AuthState } from "@shared/providers/AuthContext";

export const useAuth = (): AuthState => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth は AuthProvider の内側で使用してください");
  return ctx;
};

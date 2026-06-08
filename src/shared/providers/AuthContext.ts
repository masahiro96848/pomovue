import { createContext } from "react";

import type { AppUser } from "@external/auth/session";

export type AuthState = {
  user: AppUser | null;
  isPending: boolean;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthState | null>(null);

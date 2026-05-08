"use client";

import { useContext } from "react";

import { AuthContext } from "@shared/providers/AuthProvider";

import type { AuthContextValue } from "@shared/providers/AuthProvider";

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

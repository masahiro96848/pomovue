"use client";

import { useContext } from "react";

import { FeatureGateContext } from "@shared/providers/FeatureGateProvider";

import type { FeatureGateContextValue } from "@shared/providers/FeatureGateProvider";

export function useFeatureGate(): FeatureGateContextValue {
  const ctx = useContext(FeatureGateContext);
  if (!ctx) throw new Error("useFeatureGate must be used within FeatureGateProvider");
  return ctx;
}

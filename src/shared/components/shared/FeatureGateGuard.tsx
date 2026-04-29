"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useFeatureGate } from "@shared/hooks/useFeatureGate";

import type { FeatureKey } from "@constants/feature-gate";

import { PageLoading } from "./PageLoading";

type FeatureGateGuardProps = {
  featureKey: FeatureKey;
  children: React.ReactNode;
};

export const FeatureGateGuard = ({ featureKey, children }: FeatureGateGuardProps) => {
  const { isUnlocked, isLoading } = useFeatureGate();
  const router = useRouter();
  const unlocked = isUnlocked(featureKey);

  useEffect(() => {
    if (!isLoading && !unlocked) {
      router.replace("/tasks");
    }
  }, [isLoading, unlocked, router]);

  if (isLoading) return <PageLoading />;
  if (!unlocked) return null;

  return <>{children}</>;
};

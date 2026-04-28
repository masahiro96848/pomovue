"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useFeatureGate } from "@shared/hooks/useFeatureGate";

import { PageLoading } from "./PageLoading";

type FeatureGateGuardProps = {
  children: React.ReactNode;
};

export const FeatureGateGuard = ({ children }: FeatureGateGuardProps) => {
  const { isUnlocked, isLoading } = useFeatureGate();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isUnlocked) {
      router.replace("/dashboard");
    }
  }, [isLoading, isUnlocked, router]);

  if (isLoading) return <PageLoading />;
  if (!isUnlocked) return null;

  return <>{children}</>;
};

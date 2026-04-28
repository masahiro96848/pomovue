"use client";

import { createContext, useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { useQuery } from "@shared/hooks/useQuery";

const UNLOCK_THRESHOLD = 10;

type FeatureGateData = {
  totalPomodoros: number;
};

export type FeatureGateContextValue = {
  isUnlocked: boolean;
  totalPomodoros: number;
  remaining: number;
  isLoading: boolean;
};

export const FeatureGateContext = createContext<FeatureGateContextValue | null>(null);

export function FeatureGateProvider({ children }: { children: React.ReactNode }) {
  const fetcher = useCallback(async (): Promise<FeatureGateData> => {
    const response = await fetch(API_ROUTES.featureGate);
    if (!response.ok) return { totalPomodoros: 0 };
    const json = (await response.json()) as { data: FeatureGateData };
    return json.data;
  }, []);

  const { data, isLoading } = useQuery<FeatureGateData>({
    fetcher,
    initialData: { totalPomodoros: 0 },
  });

  const totalPomodoros = data.totalPomodoros;
  const isUnlocked = totalPomodoros >= UNLOCK_THRESHOLD;
  const remaining = isUnlocked ? 0 : UNLOCK_THRESHOLD - totalPomodoros;

  return (
    <FeatureGateContext.Provider value={{ isUnlocked, totalPomodoros, remaining, isLoading }}>
      {children}
    </FeatureGateContext.Provider>
  );
}

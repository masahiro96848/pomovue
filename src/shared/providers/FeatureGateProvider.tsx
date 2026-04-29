"use client";

import { createContext, useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";
import { UNLOCK_CONDITIONS } from "@constants/feature-gate";

import { useQuery } from "@shared/hooks/useQuery";

import type { FeatureKey } from "@constants/feature-gate";

type FeatureGateData = {
  totalPomodoros: number;
  completedTaskCount: number;
};

export type FeatureGateContextValue = {
  isUnlocked: (key: FeatureKey) => boolean;
  remainingFor: (key: FeatureKey) => string[];
  isLoading: boolean;
};

export const FeatureGateContext = createContext<FeatureGateContextValue | null>(null);

export function FeatureGateProvider({ children }: { children: React.ReactNode }) {
  const fetcher = useCallback(async (): Promise<FeatureGateData> => {
    const response = await fetch(API_ROUTES.featureGate);
    if (!response.ok) return { totalPomodoros: 0, completedTaskCount: 0 };
    const json = (await response.json()) as { data: FeatureGateData };
    return json.data;
  }, []);

  const { data, isLoading } = useQuery<FeatureGateData>({
    fetcher,
    initialData: { totalPomodoros: 0, completedTaskCount: 0 },
  });

  const isUnlocked = useCallback(
    (key: FeatureKey): boolean => {
      const condition = UNLOCK_CONDITIONS[key];
      return (
        data.totalPomodoros >= condition.minPomodoros &&
        data.completedTaskCount >= condition.minCompletedTasks
      );
    },
    [data],
  );

  const remainingFor = useCallback(
    (key: FeatureKey): string[] => {
      const condition = UNLOCK_CONDITIONS[key];
      const messages: string[] = [];

      const remainingPomodoros = condition.minPomodoros - data.totalPomodoros;
      if (remainingPomodoros > 0) {
        messages.push(`あと${remainingPomodoros}回のポモドーロ`);
      }

      const remainingTasks = condition.minCompletedTasks - data.completedTaskCount;
      if (remainingTasks > 0) {
        messages.push(`あと${remainingTasks}個のタスク完了`);
      }

      return messages;
    },
    [data],
  );

  return (
    <FeatureGateContext.Provider value={{ isUnlocked, remainingFor, isLoading }}>
      {children}
    </FeatureGateContext.Provider>
  );
}

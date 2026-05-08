"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { useQuery } from "@shared/hooks/useQuery";

import type { InsightsData } from "../../types/insights";

export const useGetInsights = () => {
  const fetcher = useCallback(async (): Promise<InsightsData | null> => {
    const response = await fetch(API_ROUTES.insights.root);
    if (!response.ok) throw new Error("Failed to fetch insights");
    const json = (await response.json()) as { data: InsightsData };
    return json.data;
  }, []);

  return useQuery<InsightsData | null>({ fetcher, initialData: null });
};

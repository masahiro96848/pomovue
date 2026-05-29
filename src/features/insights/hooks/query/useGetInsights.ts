"use client";

import { useCallback } from "react";

import { useQuery } from "@shared/hooks/useQuery";

import { fetchInsights } from "../../api/insights";

import type { InsightsData } from "../../types/insights";

export const useGetInsights = () => {
  const fetcher = useCallback((): Promise<InsightsData | null> => fetchInsights(), []);
  return useQuery<InsightsData | null>({ fetcher, initialData: null });
};

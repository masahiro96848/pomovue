"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import type { InsightsData } from "../../types/insights";

export function useGetInsights() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [version, setVersion] = useState<number>(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(API_ROUTES.insights.root);
        if (!response.ok) throw new Error("Failed to fetch insights");
        const json = (await response.json()) as { data: InsightsData };
        if (!cancelled) setData(json.data);
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [version]);

  return { data, isLoading, refetch };
}

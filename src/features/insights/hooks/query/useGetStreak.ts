"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

type StreakData = { currentStreak: number };

export function useGetStreak() {
  const [data, setData] = useState<StreakData>({ currentStreak: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(API_ROUTES.insights.streak);
        if (!response.ok) throw new Error("Failed to fetch streak");
        const json = (await response.json()) as { data: StreakData };
        if (!cancelled) setData(json.data);
      } catch {
        if (!cancelled) setData({ currentStreak: 0 });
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

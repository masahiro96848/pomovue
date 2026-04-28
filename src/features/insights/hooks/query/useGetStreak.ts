"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

type StreakData = { currentStreak: number };

export async function fetchStreak(): Promise<StreakData> {
  const response = await fetch(API_ROUTES.insights.streak);
  if (!response.ok) throw new Error("Failed to fetch streak");
  const json = (await response.json()) as { data: StreakData };
  return json.data;
}

export function useGetStreak() {
  const [data, setData] = useState<StreakData | null>(null);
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
        const result = await fetchStreak();
        if (!cancelled) setData(result);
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

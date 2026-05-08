"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { useQuery } from "@shared/hooks/useQuery";

type StreakData = { currentStreak: number };

export const fetchStreak = async (): Promise<StreakData> => {
  const response = await fetch(API_ROUTES.insights.streak);
  if (!response.ok) throw new Error("Failed to fetch streak");
  const json = (await response.json()) as { data: StreakData };
  return json.data;
};

export const useGetStreak = () => {
  const fetcher = useCallback(async (): Promise<StreakData | null> => {
    return fetchStreak();
  }, []);

  return useQuery<StreakData | null>({ fetcher, initialData: null });
};

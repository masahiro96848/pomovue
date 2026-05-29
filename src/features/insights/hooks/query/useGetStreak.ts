"use client";

import { useCallback } from "react";

import { useQuery } from "@shared/hooks/useQuery";

import { fetchStreak, type StreakData } from "../../api/insights";

export type { StreakData, WeeklyProgress } from "../../api/insights";

export const useGetStreak = () => {
  const fetcher = useCallback((): Promise<StreakData | null> => fetchStreak(), []);
  return useQuery<StreakData | null>({ fetcher, initialData: null });
};

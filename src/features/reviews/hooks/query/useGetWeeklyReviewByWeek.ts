"use client";

import { useCallback } from "react";

import { useQuery } from "@shared/hooks/useQuery";

import { fetchWeeklyReviewByWeek } from "../../api/reviews";

import type { WeeklyReviewPageData } from "../../types/review";

const INITIAL_DATA: WeeklyReviewPageData = {
  review: null,
  prevWeekSummary: null,
  stats: null,
  navigation: { prevWeekStart: null, nextWeekStart: null },
};

export const useGetWeeklyReviewByWeek = (weekStart: string | null) => {
  const fetcher = useCallback(() => fetchWeeklyReviewByWeek(weekStart), [weekStart]);
  return useQuery<WeeklyReviewPageData>({
    fetcher,
    initialData: INITIAL_DATA,
    deps: [weekStart],
  });
};

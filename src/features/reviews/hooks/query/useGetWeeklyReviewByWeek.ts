"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { WeeklyReviewPageData } from "../../types/review";

const INITIAL_DATA: WeeklyReviewPageData = {
  review: null,
  prevWeekSummary: null,
  stats: null,
  navigation: { prevWeekStart: null, nextWeekStart: null },
};

export const useGetWeeklyReviewByWeek = (weekStart: string | null) => {
  const fetcher = useCallback(async (): Promise<WeeklyReviewPageData> => {
    const params = weekStart ? `?start=${weekStart}` : "";
    const response = await fetch(`${API_ROUTES.weeklyReviews.root}${params}`);
    if (!response.ok) await throwApiError(response, "週次振り返りの取得に失敗しました");
    const json = (await response.json()) as { data: WeeklyReviewPageData };
    return json.data;
  }, [weekStart]);

  return useQuery<WeeklyReviewPageData>({
    fetcher,
    initialData: INITIAL_DATA,
    deps: [weekStart],
  });
};

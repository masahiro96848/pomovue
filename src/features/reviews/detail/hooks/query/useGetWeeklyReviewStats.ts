"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { WeeklyReviewStats } from "../../types/review";

export const useGetWeeklyReviewStats = (id: string) => {
  const fetcher = useCallback(async (): Promise<WeeklyReviewStats | null> => {
    const response = await fetch(API_ROUTES.weeklyReviews.stats(id));
    if (!response.ok) await throwApiError(response, "週次レビュー統計の取得に失敗しました");
    const json = (await response.json()) as { data: WeeklyReviewStats };
    return json.data;
  }, [id]);

  return useQuery<WeeklyReviewStats | null>({ fetcher, initialData: null, deps: [id] });
};

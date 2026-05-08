"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { WeeklyReviewDetail } from "../../types/review";

export const useGetWeeklyReview = (id: string) => {
  const fetcher = useCallback(async (): Promise<WeeklyReviewDetail | null> => {
    const response = await fetch(API_ROUTES.weeklyReviews.detail(id));
    if (!response.ok) await throwApiError(response, "週次レビューの取得に失敗しました");
    const json = (await response.json()) as { data: WeeklyReviewDetail };
    return json.data;
  }, [id]);

  return useQuery<WeeklyReviewDetail | null>({ fetcher, initialData: null, deps: [id] });
};

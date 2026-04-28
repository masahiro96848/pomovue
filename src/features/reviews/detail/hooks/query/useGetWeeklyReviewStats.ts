"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { WeeklyReviewStats } from "../../types/review";

export function useGetWeeklyReviewStats(id: string) {
  const [data, setData] = useState<WeeklyReviewStats | null>(null);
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
        const response = await fetch(API_ROUTES.weeklyReviews.stats(id));
        if (!response.ok) await throwApiError(response, "週次レビュー統計の取得に失敗しました");
        const json = (await response.json()) as { data: WeeklyReviewStats };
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
  }, [version, id]);

  return { data, isLoading, refetch };
}

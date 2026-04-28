"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { WeeklyReview } from "../../types/review";

export function useGetWeeklyReviews() {
  const [data, setData] = useState<WeeklyReview[]>([]);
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
        const response = await fetch(API_ROUTES.weeklyReviews.list);
        if (!response.ok) await throwApiError(response, "週次レビューの取得に失敗しました");
        const json = (await response.json()) as { data: WeeklyReview[] };
        if (!cancelled) setData(json.data);
      } catch {
        if (!cancelled) setData([]);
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

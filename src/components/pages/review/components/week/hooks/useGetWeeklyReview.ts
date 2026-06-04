import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { reviewKeys } from "@/components/pages/review/shared/queryKeys";

import { fetchWeeklyReview } from "../api/weeklyReviews";

export const useGetWeeklyReview = (start: string | null) =>
  useQuery({
    queryKey: reviewKeys.week(start),
    queryFn: () => fetchWeeklyReview(start),
    // 週切替時に前週データを保持し、全画面ローディングのちらつきを防ぐ。
    placeholderData: keepPreviousData,
  });

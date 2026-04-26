import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { WeeklyReviewStats } from "../types/review";

export async function fetchWeeklyReviewStats(id: string): Promise<WeeklyReviewStats> {
  const response = await fetch(API_ROUTES.weeklyReviews.stats(id));

  if (!response.ok) {
    await throwApiError(response, "週次レビュー統計の取得に失敗しました");
  }

  const json = (await response.json()) as { data: WeeklyReviewStats };
  return json.data;
}

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { WeeklyReview } from "../types/review";

export async function fetchWeeklyReviews(): Promise<WeeklyReview[]> {
  const response = await fetch(API_ROUTES.weeklyReviews.list);

  if (!response.ok) {
    await throwApiError(response, "週次レビューの取得に失敗しました");
  }

  const json = (await response.json()) as { data: WeeklyReview[] };
  return json.data;
}

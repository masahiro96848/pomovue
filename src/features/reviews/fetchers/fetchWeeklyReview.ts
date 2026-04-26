import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { WeeklyReviewDetail } from "../types/review";

export async function fetchWeeklyReview(id: string): Promise<WeeklyReviewDetail> {
  const response = await fetch(API_ROUTES.weeklyReviews.detail(id));

  if (!response.ok) {
    await throwApiError(response, "週次レビューの取得に失敗しました");
  }

  const json = (await response.json()) as { data: WeeklyReviewDetail };
  return json.data;
}

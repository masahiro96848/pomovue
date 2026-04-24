import { API_ROUTES } from "@constants/api-routes";

import type { WeeklyReviewStats } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchWeeklyReviewStats(id: string): Promise<WeeklyReviewStats> {
  const response = await fetch(API_ROUTES.weeklyReviews.stats(id));

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: WeeklyReviewStats };
  return json.data;
}

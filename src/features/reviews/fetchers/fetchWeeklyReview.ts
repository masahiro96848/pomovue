import { API_ROUTES } from "@constants/api-routes";

import type { WeeklyReviewDetail } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchWeeklyReview(id: string): Promise<WeeklyReviewDetail> {
  const response = await fetch(API_ROUTES.weeklyReviews.detail(id));

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: WeeklyReviewDetail };
  return json.data;
}

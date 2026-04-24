import { API_ROUTES } from "@constants/api-routes";

import type { WeeklyReview } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchWeeklyReviews(): Promise<WeeklyReview[]> {
  const response = await fetch(API_ROUTES.weeklyReviews.list);

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: WeeklyReview[] };
  return json.data;
}

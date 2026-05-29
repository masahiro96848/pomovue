import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { ReflectionNote, WeeklyReviewPageData } from "../types/review";

export type UpsertWeeklyReviewInput = {
  weekStartDate: string;
  nextAction?: string | null;
  memo?: string | null;
};

export const fetchWeeklyReviewByWeek = async (
  weekStart: string | null,
): Promise<WeeklyReviewPageData> => {
  const params = weekStart ? `?start=${weekStart}` : "";
  const response = await fetch(`${API_ROUTES.weeklyReviews.root}${params}`);
  if (!response.ok) await throwApiError(response, "週次振り返りの取得に失敗しました");
  const json = (await response.json()) as { data: WeeklyReviewPageData };
  return json.data;
};

export const upsertWeeklyReview = async (
  input: UpsertWeeklyReviewInput,
): Promise<ReflectionNote> => {
  const response = await fetch(API_ROUTES.weeklyReviews.root, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "振り返りの保存に失敗しました");
  const json = (await response.json()) as { data: ReflectionNote };
  return json.data;
};

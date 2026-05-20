"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { ReflectionNote } from "../../types/review";

type UpsertInput = {
  weekStartDate: string;
  achievement: string | null;
  improvement: string | null;
  nextAction: string | null;
  memo?: string | null;
};

export const useUpsertWeeklyReview = () => {
  const execute = useCallback(async (input: UpsertInput): Promise<ReflectionNote> => {
    const response = await fetch(API_ROUTES.weeklyReviews.root, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "振り返りの保存に失敗しました");
    const json = (await response.json()) as { data: ReflectionNote };
    return json.data;
  }, []);

  return { execute };
};

"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import type { ApplyFrom } from "@external/dto/settings/settings.dto";

import { throwApiError } from "@lib/api-client";

type UpdateWeeklyGoalInput = {
  weeklyPomodoroGoal: number;
  applyFrom?: ApplyFrom;
};

export const useUpdateWeeklyGoal = () => {
  const execute = useCallback(async (input: UpdateWeeklyGoalInput): Promise<void> => {
    const response = await fetch(API_ROUTES.settings.weeklyGoal, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "週間目標の更新に失敗しました");
  }, []);

  return { execute };
};

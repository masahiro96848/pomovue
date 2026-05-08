"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";
import { type UpdateGoalInput } from "@external/dto/goal/goal.dto";

import { throwApiError } from "@lib/api-client";

export const useUpdateGoal = () => {
  const execute = useCallback(async (id: string, input: UpdateGoalInput): Promise<void> => {
    const response = await fetch(API_ROUTES.goals.detail(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "ゴールの更新に失敗しました");
  }, []);

  return { execute };
};

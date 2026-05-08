"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { CreateGoalInput } from "@external/dto/goal/goal.dto";

export const useCreateGoal = () => {
  const execute = useCallback(async (input: CreateGoalInput): Promise<string> => {
    const response = await fetch(API_ROUTES.goals.list, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "ゴールの作成に失敗しました");
    const json = (await response.json()) as { data: { id: string } };
    return json.data.id;
  }, []);

  return { execute };
};

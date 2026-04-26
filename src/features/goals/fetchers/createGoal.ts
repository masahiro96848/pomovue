import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { CreateGoalInput } from "@external/dto/goal/goal.dto";

export async function createGoal(input: CreateGoalInput): Promise<void> {
  const response = await fetch(API_ROUTES.goals.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    await throwApiError(response, "ゴールの作成に失敗しました");
  }
}

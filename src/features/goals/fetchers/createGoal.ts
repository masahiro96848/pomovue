import { API_ROUTES } from "@constants/api-routes";

import type { CreateGoalInput } from "@schemas/goal";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function createGoal(input: CreateGoalInput): Promise<void> {
  const response = await fetch(API_ROUTES.goals.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "ゴールの作成に失敗しました";
    try {
      const body = JSON.parse(text) as ApiErrorResponse;
      message = body.error.message;
    } catch {
      // JSON でないレスポンス
    }
    throw new Error(message);
  }
}

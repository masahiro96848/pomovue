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
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }
}

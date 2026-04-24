import { API_ROUTES } from "@constants/api-routes";

import type { Goal } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchGoal(id: string): Promise<Goal> {
  const response = await fetch(API_ROUTES.goals.detail(id));

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: Goal };
  return json.data;
}

import { API_ROUTES } from "@constants/api-routes";

import type { Goal } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchGoals(status?: string): Promise<Goal[]> {
  const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;

  const response = await fetch(url);

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: Goal[] };
  return json.data;
}

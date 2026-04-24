import { API_ROUTES } from "@constants/api-routes";

import type { Milestone } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchMilestones(goalId: string): Promise<Milestone[]> {
  const response = await fetch(`${API_ROUTES.milestones.list}?goalId=${goalId}`);

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: Milestone[] };
  return json.data;
}

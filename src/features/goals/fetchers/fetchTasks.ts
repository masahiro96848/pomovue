import { API_ROUTES } from "@constants/api-routes";

import type { Task } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchTasks(goalId: string): Promise<Task[]> {
  const response = await fetch(`${API_ROUTES.tasks.list}?goalId=${goalId}`);

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: Task[] };
  return json.data;
}

import { API_ROUTES } from "@constants/api-routes";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function updateGoal(id: string, input: Record<string, unknown>): Promise<void> {
  const response = await fetch(API_ROUTES.goals.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }
}

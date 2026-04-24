import { API_ROUTES } from "@constants/api-routes";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function updateTask(id: string, input: Record<string, unknown>): Promise<void> {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "タスクの更新に失敗しました";
    try {
      const body = JSON.parse(text) as ApiErrorResponse;
      message = body.error.message;
    } catch {
      // JSON でないレスポンス
    }
    throw new Error(message);
  }
}

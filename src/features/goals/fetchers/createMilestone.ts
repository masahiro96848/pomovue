import { API_ROUTES } from "@constants/api-routes";

import type { CreateMilestoneInput } from "@schemas/milestone";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function createMilestone(goalId: string, input: CreateMilestoneInput): Promise<void> {
  const response = await fetch(API_ROUTES.milestones.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ goalId, ...input }),
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "マイルストーンの作成に失敗しました";
    try {
      const body = JSON.parse(text) as ApiErrorResponse;
      message = body.error.message;
    } catch {
      // JSON でないレスポンス（Internal Server Error 等）
    }
    throw new Error(message);
  }
}

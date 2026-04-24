import { API_ROUTES } from "@constants/api-routes";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function deleteMilestone(id: string): Promise<void> {
  const response = await fetch(API_ROUTES.milestones.detail(id), {
    method: "DELETE",
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "マイルストーンの削除に失敗しました";
    try {
      const body = JSON.parse(text) as ApiErrorResponse;
      message = body.error.message;
    } catch {
      // JSON でないレスポンス
    }
    throw new Error(message);
  }
}

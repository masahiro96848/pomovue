import { API_ROUTES } from "@constants/api-routes";

import type { CreateTimeEntryInput } from "@schemas/time-entry";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function createTimeEntry(input: CreateTimeEntryInput): Promise<void> {
  const response = await fetch(API_ROUTES.timeEntries.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "タイムエントリの作成に失敗しました";
    try {
      const body = JSON.parse(text) as ApiErrorResponse;
      message = body.error.message;
    } catch {
      // JSON でないレスポンス
    }
    throw new Error(message);
  }
}

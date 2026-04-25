import { toast } from "sonner";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
  };
};

/**
 * APIレスポンスからエラーメッセージを抽出して Error を throw する。
 * レスポンスが JSON でない場合は fallbackMessage を使用。
 */
export async function throwApiError(response: Response, fallbackMessage: string): Promise<never> {
  const text = await response.text();
  let message = fallbackMessage;
  try {
    const body = JSON.parse(text) as ApiErrorBody;
    message = body.error.message;
  } catch {
    // JSON でないレスポンス
  }
  throw new Error(message);
}

/**
 * unknown な catch エラーからメッセージを取得する。
 */
export function getErrorMessage(error: unknown, fallbackMessage: string): string {
  return error instanceof Error ? error.message : fallbackMessage;
}

/**
 * unknown な catch エラーからメッセージを取得して toast.error を表示する。
 */
export function showErrorToast(error: unknown, fallbackMessage: string): void {
  toast.error(getErrorMessage(error, fallbackMessage));
}

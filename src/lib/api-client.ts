import { toast } from "sonner";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
  };
};

type ThrowApiErrorOptions = {
  /** true にすると 401 時のログイン画面リダイレクトをスキップする（認証系 API 用） */
  skipAuthRedirect?: boolean;
};

/**
 * APIレスポンスからエラーメッセージを抽出して Error を throw する。
 * 401 の場合はログイン画面へリダイレクトする（skipAuthRedirect: true で無効化）。
 * レスポンスが JSON でない場合は fallbackMessage を使用。
 */
export async function throwApiError(
  response: Response,
  fallbackMessage: string,
  options?: ThrowApiErrorOptions,
): Promise<never> {
  if (response.status === 401 && !options?.skipAuthRedirect) {
    toast.error("セッションが切れました。再度ログインしてください");
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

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
 * ネットワークエラー・タイムアウトなど種別に応じたメッセージを返す。
 */
export function getErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof TypeError && error.message === "Failed to fetch") {
    return "通信に失敗しました。接続を確認してもう一度お試しください";
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return "リクエストがタイムアウトしました。もう一度お試しください";
  }
  return error instanceof Error ? error.message : fallbackMessage;
}

/**
 * unknown な catch エラーからメッセージを取得して toast.error を表示する。
 */
export function showErrorToast(error: unknown, fallbackMessage: string): void {
  toast.error(getErrorMessage(error, fallbackMessage));
}

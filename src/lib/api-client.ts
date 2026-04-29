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

/** ステータスコード別のデフォルトメッセージ */
const STATUS_MESSAGE: Record<number, string> = {
  403: "この操作を行う権限がありません",
  404: "データが見つかりません。ページを更新してください",
  409: "データが競合しています。ページを更新してください",
  422: "入力内容に誤りがあります",
  429: "リクエストが多すぎます。しばらくしてから再度お試しください",
  500: "サーバーエラーが発生しました。しばらくしてから再度お試しください",
  502: "サーバーに接続できません。しばらくしてから再度お試しください",
  503: "サービスが一時的に利用できません。しばらくしてから再度お試しください",
};

/**
 * APIレスポンスからエラーメッセージを抽出して Error を throw する。
 * 401 の場合はログイン画面へリダイレクトする（skipAuthRedirect: true で無効化）。
 * レスポンスが JSON でない場合はステータスコード別メッセージ → fallbackMessage の順で使用。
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
  let message: string | undefined;
  try {
    const body = JSON.parse(text) as ApiErrorBody;
    message = body.error.message;
  } catch {
    // JSON でないレスポンス — ステータスコード別メッセージにフォールバック
  }
  throw new Error(message ?? STATUS_MESSAGE[response.status] ?? fallbackMessage);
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

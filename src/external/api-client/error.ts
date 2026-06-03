import type { components } from "./generated/types";

type ApiErrorBody = components["schemas"]["Error"];

// openapi-fetch は非 2xx 時にレスポンスボディ（{ error: { code, message } }）を error として返す。
const isApiErrorBody = (value: unknown): value is ApiErrorBody => {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const inner = (value as { error: unknown }).error;
  return typeof inner === "object" && inner !== null && "code" in inner && "message" in inner;
};

// API エラーを統一的に Error として投げる。401（未認証）はログイン画面へ自動リダイレクトする。
// 戻り値型を never にすることで、呼び出し側で error 判定後に data が確定する。
export const throwApiError = (error: unknown, fallbackMessage: string): never => {
  if (isApiErrorBody(error)) {
    if (error.error.code === "unauthorized" && typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error(error.error.message || fallbackMessage);
  }

  throw new Error(fallbackMessage);
};

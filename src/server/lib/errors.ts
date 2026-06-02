import type { ContentfulStatusCode } from "hono/utils/http-status";

export type ErrorCode =
  | "unauthorized"
  | "not_found"
  | "validation_error"
  | "bad_request"
  | "internal_error";

const statusByCode: Record<ErrorCode, ContentfulStatusCode> = {
  unauthorized: 401,
  not_found: 404,
  validation_error: 422,
  bad_request: 400,
  internal_error: 500,
};

// API 全体で投げる業務エラー。errorHandler が code/message を統一フォーマットに整形する。
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: ContentfulStatusCode;

  constructor(code: ErrorCode, message: string, status?: ContentfulStatusCode) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status ?? statusByCode[code];
  }
}

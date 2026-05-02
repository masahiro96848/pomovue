import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { PayloadTooLargeError } from "@lib/api-validation";
import { AppError } from "@lib/errors";

import type { AppErrorCode } from "@lib/errors";

type ErrorResponseBody = {
  error: {
    code: AppErrorCode;
    message: string;
    details?: Record<string, string[]>;
  };
};

/** 成功レスポンス */
export const successResponse = <T>(data: T, status = 200) => {
  return NextResponse.json({ data }, { status });
};

/** エラーレスポンス */
export const errorResponse = (code: AppErrorCode, message: string, status?: number) => {
  const body: ErrorResponseBody = { error: { code, message } };
  const resolvedStatus = status ?? new AppError(code, message).status;
  return NextResponse.json(body, { status: resolvedStatus });
};

/** Zod バリデーションエラーレスポンス */
const validationErrorResponse = (error: ZodError) => {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!details[key]) details[key] = [];
    details[key].push(issue.message);
  }

  const body: ErrorResponseBody = {
    error: {
      code: "validation_error",
      message: "入力内容に誤りがあります",
      details,
    },
  };
  return NextResponse.json(body, { status: 422 });
};

/** API Route のエラーハンドリング */
export const handleApiError = (error: unknown) => {
  if (error instanceof AppError) {
    return errorResponse(error.code, error.message, error.status);
  }

  if (error instanceof ZodError) {
    return validationErrorResponse(error);
  }

  if (error instanceof PayloadTooLargeError) {
    return errorResponse("bad_request", error.message, 413);
  }

  Sentry.captureException(error);

  console.error(
    JSON.stringify({
      level: "error",
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    }),
  );
  const message =
    process.env.NODE_ENV === "development" && error instanceof Error
      ? `予期しないエラー: ${error.message}`
      : "予期しないエラーが発生しました";
  return errorResponse("internal_server_error", message);
};

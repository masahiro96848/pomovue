import { AppError } from "../lib/errors";

import type { ErrorHandler } from "hono";
import type { AppEnv } from "../types";

// 例外を統一フォーマット { error: { code, message } } に変換する onError ハンドラ。
export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }

  console.error(err);
  return c.json(
    { error: { code: "internal_error", message: "サーバーエラーが発生しました" } },
    500,
  );
};

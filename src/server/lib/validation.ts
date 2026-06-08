import type { Context } from "hono";
import type { BaseIssue } from "valibot";

type Issues = [BaseIssue<unknown>, ...BaseIssue<unknown>[]];
type ValidationResult = { success: true } | { success: false; issues: Issues };

// vValidator の hook。検証失敗時に 422 + 統一フォーマット { error: { code, message, details } } を返す。
// 各ルートで vValidator("json" | "query", schema, validationHook) として渡す。
export const validationHook = (result: ValidationResult, c: Context) => {
  if (result.success) return;

  const details: Record<string, string[]> = {};
  for (const issue of result.issues) {
    const key = issue.path?.map((p) => String(p.key)).join(".") || "_";
    (details[key] ??= []).push(issue.message);
  }

  return c.json(
    {
      error: { code: "validation_error" as const, message: "入力内容を確認してください", details },
    },
    422,
  );
};

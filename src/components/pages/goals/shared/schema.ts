import * as v from "valibot";

import type { components } from "@external/api-client/generated/types";

type GoalCreate = components["schemas"]["GoalCreate"];
type GoalUpdate = components["schemas"]["GoalUpdate"];

export const GOAL_STATUSES = ["active", "completed", "archived"] as const;

// ゴール作成/編集フォームの入力スキーマ。空文字は「未入力」として後段で undefined に正規化する。
export const goalFormSchema = v.pipe(
  v.object({
    name: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "ゴール名を入力してください"),
      v.maxLength(100, "ゴール名は100文字以内で入力してください"),
    ),
    description: v.pipe(v.string(), v.maxLength(2000, "説明は2000文字以内で入力してください")),
    color: v.pipe(v.string(), v.maxLength(20)),
    startDate: v.string(),
    endDate: v.string(),
    status: v.picklist(GOAL_STATUSES),
  }),
  v.forward(
    v.partialCheck(
      [["startDate"], ["endDate"]],
      (input) => input.startDate === "" || input.endDate === "" || input.endDate >= input.startDate,
      "終了日は開始日以降にしてください",
    ),
    ["endDate"],
  ),
);

export type GoalFormValues = v.InferOutput<typeof goalFormSchema>;

const emptyToUndefined = (value: string): string | undefined => (value === "" ? undefined : value);

// フォーム値 → 作成 API 入力（status は作成では受け付けないため含めない）
export const toGoalCreateInput = (values: GoalFormValues): GoalCreate => ({
  name: values.name,
  description: emptyToUndefined(values.description),
  color: emptyToUndefined(values.color),
  startDate: emptyToUndefined(values.startDate),
  endDate: emptyToUndefined(values.endDate),
});

// フォーム値 → 更新 API 入力（status を含める）
export const toGoalUpdateInput = (values: GoalFormValues): GoalUpdate => ({
  ...toGoalCreateInput(values),
  status: values.status,
});

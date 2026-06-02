import * as v from "valibot";

const dateString = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/, "日付形式が不正です（YYYY-MM-DD）"),
);

const note = v.pipe(v.string(), v.maxLength(2000, "2000文字以内で入力してください"));

export const listWeeklyReviewQuerySchema = v.object({
  start: v.optional(dateString),
});

export const upsertWeeklyReviewSchema = v.object({
  weekStartDate: dateString,
  nextAction: v.nullish(note),
  memo: v.nullish(note),
});

import * as v from "valibot";

const dateString = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/, "日付形式が不正です（YYYY-MM-DD）"),
);

export const weeklyReportQuerySchema = v.object({
  from: dateString,
  to: dateString,
});

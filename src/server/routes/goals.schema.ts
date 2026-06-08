import * as v from "valibot";

const goalStatus = v.picklist(["active", "completed", "archived"]);
const optionalDate = v.optional(v.pipe(v.string(), v.isoDate("YYYY-MM-DD 形式で入力してください")));

export const listGoalsQuerySchema = v.object({ status: v.optional(goalStatus) });

export const createGoalSchema = v.pipe(
  v.object({
    name: v.pipe(
      v.string(),
      v.minLength(1, "ゴール名を入力してください"),
      v.maxLength(100, "100文字以内で入力してください"),
    ),
    description: v.optional(v.pipe(v.string(), v.maxLength(2000))),
    color: v.optional(v.pipe(v.string(), v.maxLength(20))),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
  v.forward(
    v.check(
      (input) => !input.startDate || !input.endDate || input.startDate <= input.endDate,
      "終了日は開始日以降にしてください",
    ),
    ["endDate"],
  ),
);

export const updateGoalSchema = v.pipe(
  v.object({
    name: v.optional(
      v.pipe(
        v.string(),
        v.minLength(1, "ゴール名を入力してください"),
        v.maxLength(100, "100文字以内で入力してください"),
      ),
    ),
    description: v.optional(v.pipe(v.string(), v.maxLength(2000))),
    color: v.optional(v.pipe(v.string(), v.maxLength(20))),
    status: v.optional(goalStatus),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
  v.forward(
    v.check(
      (input) => !input.startDate || !input.endDate || input.startDate <= input.endDate,
      "終了日は開始日以降にしてください",
    ),
    ["endDate"],
  ),
);

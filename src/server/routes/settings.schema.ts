import * as v from "valibot";

export const updateProfileSchema = v.object({
  name: v.pipe(
    v.string(),
    v.minLength(1, "名前を入力してください"),
    v.maxLength(50, "50文字以内で入力してください"),
  ),
});

export const updateWeeklyGoalSchema = v.object({
  weeklyPomodoroGoal: v.pipe(
    v.number(),
    v.integer("整数で入力してください"),
    v.minValue(1, "1以上で入力してください"),
    v.maxValue(50, "50以内で入力してください"),
  ),
  applyFrom: v.optional(v.picklist(["this_week", "next_week"]), "this_week"),
});

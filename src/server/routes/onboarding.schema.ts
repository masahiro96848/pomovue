import * as v from "valibot";

export const completeOnboardingSchema = v.object({
  weeklyPomodoroGoal: v.pipe(
    v.number(),
    v.integer("整数で入力してください"),
    v.minValue(1, "1以上で入力してください"),
    v.maxValue(50, "50以内で入力してください"),
  ),
  usagePurpose: v.optional(v.picklist(["under5", "5-10", "10-20", "over20"])),
  goal: v.optional(
    v.object({
      name: v.pipe(
        v.string(),
        v.minLength(1, "ゴール名を入力してください"),
        v.maxLength(100, "100文字以内で入力してください"),
      ),
      color: v.optional(v.pipe(v.string(), v.maxLength(20, "カラーが不正です"))),
    }),
  ),
});

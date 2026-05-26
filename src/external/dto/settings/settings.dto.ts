import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().min(1, "名前を入力してください").max(50, "名前は50文字以内で入力してください"),
});

export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;

export const WEEKLY_POMODORO_GOAL_MIN = 1;
export const WEEKLY_POMODORO_GOAL_MAX = 50;

export const APPLY_FROM_VALUES = ["this_week", "next_week"] as const;
export type ApplyFrom = (typeof APPLY_FROM_VALUES)[number];

export const updateWeeklyGoalSchema = z.object({
  weeklyPomodoroGoal: z
    .number()
    .int("整数で入力してください")
    .min(WEEKLY_POMODORO_GOAL_MIN, `${WEEKLY_POMODORO_GOAL_MIN}以上で入力してください`)
    .max(WEEKLY_POMODORO_GOAL_MAX, `${WEEKLY_POMODORO_GOAL_MAX}以下で入力してください`),
  applyFrom: z.enum(APPLY_FROM_VALUES).default("this_week"),
});

export type UpdateWeeklyGoalInput = z.infer<typeof updateWeeklyGoalSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "現在のパスワードを入力してください"),
    newPassword: z.string().min(8, "8文字以上で入力してください"),
    confirmPassword: z.string().min(1, "確認用パスワードを入力してください"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "パスワードが一致しません",
    path: ["confirmPassword"],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export const changePasswordApiSchema = z.object({
  currentPassword: z.string().min(1, "現在のパスワードを入力してください"),
  newPassword: z.string().min(8, "8文字以上で入力してください"),
});

export type ChangePasswordApiInput = z.infer<typeof changePasswordApiSchema>;

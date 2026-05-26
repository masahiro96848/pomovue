import { z } from "zod";

import { WEEKLY_POMODORO_GOAL_MAX, WEEKLY_POMODORO_GOAL_MIN } from "../settings/settings.dto";

/** オンボーディング Step 2 で選択する利用目的のキー（User.usagePurpose に保存）*/
export const USAGE_PURPOSE_KEYS = [
  "study",
  "work",
  "side_project",
  "exam",
  "creative",
  "hobby",
  "health",
  "other",
] as const;

export type UsagePurposeKey = (typeof USAGE_PURPOSE_KEYS)[number];

/** オンボーディング Step 3 のゴール期間プリセットキー */
export const DURATION_KEYS = ["1m", "3m", "6m", "1y", "none"] as const;

export type DurationKey = (typeof DURATION_KEYS)[number];

const goalSchema = z.object({
  name: z.string().min(1, "ゴール名を入力してください").max(100, "100文字以内で入力してください"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "色の形式が不正です"),
  duration: z.enum(DURATION_KEYS).optional(),
});

export const completeOnboardingSchema = z.object({
  usagePurpose: z.enum(USAGE_PURPOSE_KEYS).optional(),
  weeklyPomodoroGoal: z
    .number()
    .int("整数で入力してください")
    .min(WEEKLY_POMODORO_GOAL_MIN, `${WEEKLY_POMODORO_GOAL_MIN}以上で入力してください`)
    .max(WEEKLY_POMODORO_GOAL_MAX, `${WEEKLY_POMODORO_GOAL_MAX}以下で入力してください`)
    .optional(),
  goal: goalSchema.optional(),
  enableNotification: z.boolean().optional(),
});

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;

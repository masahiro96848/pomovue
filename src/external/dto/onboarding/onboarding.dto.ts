import { z } from "zod";

import { DURATION_KEYS } from "@features/onboarding/constants/durations";
import { USAGE_PURPOSE_KEYS } from "@features/onboarding/constants/usage-purpose";

import { WEEKLY_POMODORO_GOAL_MAX, WEEKLY_POMODORO_GOAL_MIN } from "../settings/settings.dto";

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

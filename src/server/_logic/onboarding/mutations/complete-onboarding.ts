import { eq } from "drizzle-orm";

import { user } from "@external/auth/schema";
import { goals } from "@external/db/drizzle";

import { AppError } from "../../../lib/errors";

import type { Db } from "@server/types";
import type { CompleteOnboardingInput, CompleteOnboardingResult } from "../types";

// 初回セットアップを 1 リクエストで確定する。
// onboardedAt・週間目標・学習時間バケットをまとめて更新し、goal 指定があれば
// 同一 batch で最初のゴールを作成する（user 更新とゴール作成の原子性を担保）。
export const completeOnboarding = async (
  db: Db,
  userId: string,
  input: CompleteOnboardingInput,
): Promise<CompleteOnboardingResult> => {
  const now = new Date();
  const usagePurpose = input.usagePurpose ?? null;

  const userUpdate = db
    .update(user)
    .set({
      onboardedAt: now,
      weeklyPomodoroGoal: input.weeklyPomodoroGoal,
      usagePurpose,
      updatedAt: now,
    })
    .where(eq(user.id, userId));

  if (!input.goal) {
    await userUpdate;
    return {
      onboardedAt: now,
      weeklyPomodoroGoal: input.weeklyPomodoroGoal,
      usagePurpose,
      goal: null,
    };
  }

  const [, inserted] = await db.batch([
    userUpdate,
    db.insert(goals).values({ name: input.goal.name, color: input.goal.color, userId }).returning(),
  ]);

  const goal = inserted[0];
  if (!goal) throw new AppError("internal_error", "オンボーディングに失敗しました");

  return { onboardedAt: now, weeklyPomodoroGoal: input.weeklyPomodoroGoal, usagePurpose, goal };
};

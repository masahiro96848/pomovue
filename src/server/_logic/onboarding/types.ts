import type { Goal } from "@external/db/drizzle";

export type LearningTimeBucket = "under5" | "5-10" | "10-20" | "over20";

export type CompleteOnboardingInput = {
  weeklyPomodoroGoal: number;
  usagePurpose?: LearningTimeBucket;
  goal?: { name: string; color?: string };
};

export type CompleteOnboardingResult = {
  onboardedAt: Date;
  weeklyPomodoroGoal: number;
  usagePurpose: string | null;
  goal: Goal | null;
};

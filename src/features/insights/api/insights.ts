import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { InsightsData } from "../types/insights";

export type WeeklyProgress = {
  completed: number;
  goal: number;
};

export type StreakData = {
  currentStreak: number;
  weeklyProgress: WeeklyProgress | null;
};

export const fetchInsights = async (): Promise<InsightsData> => {
  const response = await fetch(API_ROUTES.insights.root);
  if (!response.ok) await throwApiError(response, "インサイトの取得に失敗しました");
  const json = (await response.json()) as { data: InsightsData };
  return json.data;
};

export const fetchStreak = async (): Promise<StreakData> => {
  const response = await fetch(API_ROUTES.insights.streak);
  if (!response.ok) await throwApiError(response, "ストリークの取得に失敗しました");
  const json = (await response.json()) as { data: StreakData };
  return json.data;
};

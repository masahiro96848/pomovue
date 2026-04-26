import { API_ROUTES } from "@constants/api-routes";

type StreakData = { currentStreak: number };

export async function fetchStreak(): Promise<StreakData> {
  const response = await fetch(API_ROUTES.insights.streak);

  if (!response.ok) {
    throw new Error("Failed to fetch streak");
  }

  const json = (await response.json()) as { data: StreakData };
  return json.data;
}

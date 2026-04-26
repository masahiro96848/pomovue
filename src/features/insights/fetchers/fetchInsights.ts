import { API_ROUTES } from "@constants/api-routes";

import type { InsightsData } from "../types/insights";

export async function fetchInsights(): Promise<InsightsData> {
  const response = await fetch(API_ROUTES.insights.root);

  if (!response.ok) {
    throw new Error("Failed to fetch insights");
  }

  const json = (await response.json()) as { data: InsightsData };
  return json.data;
}

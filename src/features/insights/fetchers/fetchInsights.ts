import { API_ROUTES } from "@constants/api-routes";

import type { InsightPeriod, InsightsData } from "../types";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function fetchInsights(period: InsightPeriod): Promise<InsightsData> {
  const response = await fetch(`${API_ROUTES.insights}?period=${period}`);

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }

  const json = (await response.json()) as { data: InsightsData };
  return json.data;
}

import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type WeeklyReviewData = components["schemas"]["WeeklyReviewData"];

// start 省略時はサーバ側で「直前の完結週」を返す。
export const fetchWeeklyReview = async (start: string | null): Promise<WeeklyReviewData> => {
  const { data, error } = await apiClient.GET("/api/weekly-reviews", {
    params: { query: { start: start ?? undefined } },
  });
  if (error) throwApiError(error, "週次振り返りの取得に失敗しました");
  if (!data) throw new Error("週次振り返りの取得に失敗しました");
  return data.data;
};

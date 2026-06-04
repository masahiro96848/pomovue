import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type WeeklyReviewUpsert = components["schemas"]["WeeklyReviewUpsert"];
type ReflectionNote = components["schemas"]["ReflectionNote"];

export const upsertReviewNote = async (input: WeeklyReviewUpsert): Promise<ReflectionNote> => {
  const { data, error } = await apiClient.PATCH("/api/weekly-reviews", { body: input });
  if (error) throwApiError(error, "振り返りの保存に失敗しました");
  if (!data) throw new Error("振り返りの保存に失敗しました");
  return data.data;
};

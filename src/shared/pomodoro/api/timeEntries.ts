import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type TimeEntryCreate = components["schemas"]["TimeEntryCreate"];
type TimeEntryUpdate = components["schemas"]["TimeEntryUpdate"];

// ポモドーロの自動記録・中断記録を作成する（冪等: 既存なら 200 で同じ entry を返す）。
// 作成された（または既存の）エントリ ID を返す。
export const createTimeEntry = async (input: TimeEntryCreate): Promise<string> => {
  const { data, error } = await apiClient.POST("/api/time-entries", { body: input });
  if (error) throwApiError(error, "記録の作成に失敗しました");
  if (!data) throw new Error("記録の作成に失敗しました");
  return data.data.id;
};

// 記録済みエントリの集中度を後から更新する。
export const updateTimeEntry = async (id: string, input: TimeEntryUpdate): Promise<void> => {
  const { error } = await apiClient.PATCH("/api/time-entries/{id}", {
    params: { path: { id } },
    body: input,
  });
  if (error) throwApiError(error, "記録の更新に失敗しました");
};

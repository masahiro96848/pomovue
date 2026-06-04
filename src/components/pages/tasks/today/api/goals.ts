import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

// tasks 画面内で使うゴール取得（フォーム選択肢・カードの色/名前用）。
// 画面間 import 禁止のため goals 画面の api は import せず、tasks ローカルに薄く複製する
// （queryKey は goalKeys を共有してキャッシュは一本化）。
export const fetchGoals = async (): Promise<Goal[]> => {
  const { data, error } = await apiClient.GET("/api/goals");
  if (error) throwApiError(error, "ゴールの取得に失敗しました");
  if (!data) throw new Error("ゴールの取得に失敗しました");
  return data.data;
};

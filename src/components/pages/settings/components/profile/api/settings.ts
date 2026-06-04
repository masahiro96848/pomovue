import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type SettingsProfile = components["schemas"]["SettingsProfile"];
type UpdateProfile = components["schemas"]["UpdateProfile"];

export const fetchProfile = async (): Promise<SettingsProfile> => {
  const { data, error } = await apiClient.GET("/api/settings/profile");
  if (error) throwApiError(error, "プロフィールの取得に失敗しました");
  if (!data) throw new Error("プロフィールの取得に失敗しました");
  return data.data;
};

export const updateProfile = async (input: UpdateProfile): Promise<SettingsProfile> => {
  const { data, error } = await apiClient.PATCH("/api/settings/profile", { body: input });
  if (error) throwApiError(error, "プロフィールの更新に失敗しました");
  if (!data) throw new Error("プロフィールの更新に失敗しました");
  return data.data;
};

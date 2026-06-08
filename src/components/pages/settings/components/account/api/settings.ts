import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type AccountDeletion = components["schemas"]["AccountDeletion"];

export const deleteAccount = async (): Promise<AccountDeletion> => {
  const { data, error } = await apiClient.DELETE("/api/settings/account");
  if (error) throwApiError(error, "アカウントの削除に失敗しました");
  if (!data) throw new Error("アカウントの削除に失敗しました");
  return data.data;
};

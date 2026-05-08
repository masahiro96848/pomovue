"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const useDeleteAccount = () => {
  const execute = useCallback(async () => {
    const response = await fetch(API_ROUTES.settings.account, {
      method: "DELETE",
    });
    if (!response.ok) await throwApiError(response, "アカウントの削除に失敗しました");
  }, []);

  return { execute };
};

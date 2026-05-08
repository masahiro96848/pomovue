"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const useUpdatePassword = () => {
  const execute = useCallback(async (input: { currentPassword: string; newPassword: string }) => {
    const response = await fetch(API_ROUTES.settings.password, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "パスワードの更新に失敗しました");
  }, []);

  return { execute };
};

"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const useUpdateProfile = () => {
  const execute = useCallback(async (input: { name: string }) => {
    const response = await fetch(API_ROUTES.settings.profile, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "プロフィールの更新に失敗しました");
  }, []);

  return { execute };
};

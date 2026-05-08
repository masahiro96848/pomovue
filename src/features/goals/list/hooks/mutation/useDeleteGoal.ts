"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const useDeleteGoal = () => {
  const execute = useCallback(async (id: string) => {
    const response = await fetch(API_ROUTES.goals.detail(id), {
      method: "DELETE",
    });
    if (!response.ok) await throwApiError(response, "ゴールの削除に失敗しました");
  }, []);

  return { execute };
};

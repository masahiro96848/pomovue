"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const useDeleteMilestone = () => {
  const execute = useCallback(async (id: string) => {
    const response = await fetch(API_ROUTES.milestones.detail(id), {
      method: "DELETE",
    });
    if (!response.ok) await throwApiError(response, "マイルストーンの削除に失敗しました");
  }, []);

  return { execute };
};

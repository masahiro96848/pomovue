"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";
import { type UpdateMilestoneInput } from "@external/dto/milestone/milestone.dto";

import { throwApiError } from "@lib/api-client";

export const useUpdateMilestone = () => {
  const execute = useCallback(async (id: string, input: UpdateMilestoneInput): Promise<void> => {
    const response = await fetch(API_ROUTES.milestones.detail(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "マイルストーンの更新に失敗しました");
  }, []);

  return { execute };
};

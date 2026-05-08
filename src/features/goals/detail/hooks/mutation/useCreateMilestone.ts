"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { CreateMilestoneInput } from "@external/dto/milestone/milestone.dto";

export const useCreateMilestone = () => {
  const execute = useCallback(async (goalId: string, input: CreateMilestoneInput) => {
    const response = await fetch(API_ROUTES.milestones.list, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId, ...input }),
    });
    if (!response.ok) await throwApiError(response, "マイルストーンの作成に失敗しました");
  }, []);

  return { execute };
};

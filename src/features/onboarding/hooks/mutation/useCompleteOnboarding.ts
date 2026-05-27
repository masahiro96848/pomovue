"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import type { CompleteOnboardingInput } from "@external/dto/onboarding/onboarding.dto";

import { throwApiError } from "@lib/api-client";

export const useCompleteOnboarding = () => {
  const execute = useCallback(async (input: CompleteOnboardingInput): Promise<void> => {
    const response = await fetch(API_ROUTES.onboarding.complete, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "オンボーディングの保存に失敗しました");
  }, []);

  return { execute };
};

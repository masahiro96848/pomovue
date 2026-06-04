import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type OnboardingComplete = components["schemas"]["OnboardingComplete"];
type OnboardingResult = components["schemas"]["OnboardingResult"];

export const completeOnboarding = async (input: OnboardingComplete): Promise<OnboardingResult> => {
  const { data, error } = await apiClient.POST("/api/onboarding", { body: input });
  if (error) throwApiError(error, "オンボーディングに失敗しました");
  if (!data) throw new Error("オンボーディングに失敗しました");
  return data.data;
};

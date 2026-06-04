import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { completeOnboarding } from "../api/onboarding";

export const useCompleteOnboarding = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: completeOnboarding,
    // ゴールを作成した場合に備えて一覧キャッシュを無効化する。
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.lists() }),
  });
};

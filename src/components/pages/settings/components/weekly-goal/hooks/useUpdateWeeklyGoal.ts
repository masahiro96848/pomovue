import { useMutation, useQueryClient } from "@tanstack/react-query";

import { settingsKeys } from "@/components/pages/settings/shared/queryKeys";

import { updateWeeklyGoal } from "../api/settings";

export const useUpdateWeeklyGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateWeeklyGoal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsKeys.profile() }),
  });
};

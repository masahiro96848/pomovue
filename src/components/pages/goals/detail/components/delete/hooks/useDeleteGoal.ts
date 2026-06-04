import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { deleteGoal } from "../api/goals";

export const useDeleteGoal = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteGoal(id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: goalKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: goalKeys.lists() });
    },
  });
};

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { updateGoal } from "../api/goals";

import type { components } from "@external/api-client/generated/types";

type GoalUpdate = components["schemas"]["GoalUpdate"];

export const useUpdateGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: GoalUpdate }) => updateGoal(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.lists() }),
  });
};

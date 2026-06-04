import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";
import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { updateTask } from "../api/tasks";

import type { components } from "@external/api-client/generated/types";

type TaskUpdate = components["schemas"]["TaskUpdate"];

export const useUpdateGoalTask = (goalId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TaskUpdate }) => updateTask(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalKeys.tasks(goalId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
};

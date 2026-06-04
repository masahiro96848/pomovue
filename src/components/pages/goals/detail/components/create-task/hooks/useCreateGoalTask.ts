import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";
import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { createTask } from "../api/tasks";

export const useCreateGoalTask = (goalId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalKeys.tasks(goalId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
};

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";
import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { deleteTask } from "../api/tasks";

export const useDeleteGoalTask = (goalId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalKeys.tasks(goalId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
};

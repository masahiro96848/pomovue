import { useMutation, useQueryClient } from "@tanstack/react-query";

import { taskKeys } from "../../shared/queryKeys";

import { createTask } from "../api/tasks";

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTask,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: taskKeys.lists() }),
  });
};

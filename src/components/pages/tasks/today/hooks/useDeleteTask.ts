import { useMutation, useQueryClient } from "@tanstack/react-query";

import { taskKeys } from "../../shared/queryKeys";

import { deleteTask } from "../api/tasks";

export const useDeleteTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTask,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: taskKeys.lists() }),
  });
};

import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoalTasks } from "../api/tasks";

export const useGetGoalTasks = (goalId: string) =>
  useQuery({ queryKey: goalKeys.tasks(goalId), queryFn: () => fetchGoalTasks(goalId) });

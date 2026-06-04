import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoal } from "../api/goal";

export const useGetGoal = (id: string) =>
  useQuery({ queryKey: goalKeys.detail(id), queryFn: () => fetchGoal(id) });

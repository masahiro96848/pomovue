import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoals } from "../api/goals";

export const useGetGoals = () => useQuery({ queryKey: goalKeys.list({}), queryFn: fetchGoals });

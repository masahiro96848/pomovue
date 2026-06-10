import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoals } from "../api/goals";

// queryKey は goals 画面の goalKeys を共有し、キャッシュを一本化する（queryKey 定数は画面間 import の例外）。
export const useGetGoals = () => useQuery({ queryKey: goalKeys.list({}), queryFn: fetchGoals });

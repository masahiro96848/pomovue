import { useQuery } from "@tanstack/react-query";

import { insightKeys } from "@/components/pages/insights/shared/queryKeys";

import { fetchInsights } from "../api/insights";

export const useGetInsights = () =>
  useQuery({ queryKey: insightKeys.summary(), queryFn: fetchInsights });

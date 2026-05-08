"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { Milestone } from "../../types/milestone";

export const useGetMilestones = (goalId: string) => {
  const fetcher = useCallback(async (): Promise<Milestone[]> => {
    const response = await fetch(`${API_ROUTES.milestones.list}?goalId=${goalId}`);
    if (!response.ok) await throwApiError(response, "マイルストーンの取得に失敗しました");
    const json = (await response.json()) as { data: Milestone[] };
    return json.data;
  }, [goalId]);

  return useQuery<Milestone[]>({ fetcher, initialData: [], deps: [goalId] });
};

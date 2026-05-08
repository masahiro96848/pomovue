"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { Goal } from "../../types/goal";

export const fetchGoals = async (status?: string): Promise<Goal[]> => {
  const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;
  const response = await fetch(url);
  if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
  const json = (await response.json()) as { data: Goal[] };
  return json.data;
};

export const useGetGoals = (status?: string) => {
  const fetcher = useCallback(async (): Promise<Goal[]> => {
    return fetchGoals(status);
  }, [status]);

  return useQuery<Goal[]>({ fetcher, initialData: [], deps: [status] });
};

"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { Goal, GoalWithStats } from "../../types/goal";

export const fetchGoals = async (status?: string): Promise<Goal[]> => {
  const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;
  const response = await fetch(url);
  if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
  const json = (await response.json()) as { data: Goal[] };
  return json.data;
};

const fetchGoalsWithStats = async (status?: string): Promise<GoalWithStats[]> => {
  const params = new URLSearchParams({ withStats: "1" });
  if (status) params.set("status", status);
  const response = await fetch(`${API_ROUTES.goals.list}?${params}`);
  if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
  const json = (await response.json()) as { data: GoalWithStats[] };
  return json.data;
};

export const useGetGoalsWithStats = (status?: string) => {
  const fetcher = useCallback(async (): Promise<GoalWithStats[]> => {
    return fetchGoalsWithStats(status);
  }, [status]);

  return useQuery<GoalWithStats[]>({ fetcher, initialData: [], deps: [status] });
};

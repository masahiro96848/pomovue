"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { Goal } from "../../types/goal";

export const useGetGoal = (id: string) => {
  const fetcher = useCallback(async (): Promise<Goal | null> => {
    const response = await fetch(API_ROUTES.goals.detail(id));
    if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
    const json = (await response.json()) as { data: Goal };
    return json.data;
  }, [id]);

  return useQuery<Goal | null>({ fetcher, initialData: null, deps: [id] });
};

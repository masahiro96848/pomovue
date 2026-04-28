"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { Goal } from "../../types/goal";

export async function fetchGoals(status?: string): Promise<Goal[]> {
  const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;
  const response = await fetch(url);
  if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
  const json = (await response.json()) as { data: Goal[] };
  return json.data;
}

export function useGetGoals(status?: string) {
  const [data, setData] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [version, setVersion] = useState<number>(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;
        const response = await fetch(url);
        if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
        const json = (await response.json()) as { data: Goal[] };
        if (!cancelled) setData(json.data);
      } catch {
        if (!cancelled) setData([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [version, status]);

  return { data, isLoading, refetch };
}

"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { Milestone } from "../../types/milestone";

export function useGetMilestones(goalId: string) {
  const [data, setData] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [version, setVersion] = useState<number>(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  const silentRefetch = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(`${API_ROUTES.milestones.list}?goalId=${goalId}`);
        if (!response.ok) await throwApiError(response, "マイルストーンの取得に失敗しました");
        const json = (await response.json()) as { data: Milestone[] };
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
  }, [version, goalId]);

  return { data, setData, isLoading, refetch, silentRefetch };
}

"use client";

import { useCallback, useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { GoalTreeItem } from "../../types/goal-tree";

const fetchGoalTree = async (): Promise<GoalTreeItem[]> => {
  const response = await fetch(API_ROUTES.goals.tree);
  if (!response.ok) await throwApiError(response, "ゴールツリーの取得に失敗しました");
  const json = (await response.json()) as { data: GoalTreeItem[] };
  return json.data;
};

type UseGetGoalTreeReturn = {
  data: GoalTreeItem[];
  isLoading: boolean;
  silentRefetch: () => void;
};

/** open が true になったタイミングで API を呼ぶ */
export const useGetGoalTree = (open: boolean): UseGetGoalTreeReturn => {
  const [data, setData] = useState<GoalTreeItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [version, setVersion] = useState<number>(0);

  const silentRefetch = useCallback((): void => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const load = async (): Promise<void> => {
      if (!cancelled) setIsLoading(true);
      try {
        const result = await fetchGoalTree();
        if (!cancelled) setData(result);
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
  }, [open, version]);

  return { data, isLoading, silentRefetch };
};

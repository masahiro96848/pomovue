"use client";

import { useEffect, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { TaskHistoryEntry } from "../../types/task-history";

type UseGetTaskHistoryReturn = {
  data: TaskHistoryEntry[];
  isLoading: boolean;
  refetch: () => void;
};

const fetchTaskHistory = async (taskId: string): Promise<TaskHistoryEntry[]> => {
  const response = await fetch(API_ROUTES.tasks.history(taskId));
  if (!response.ok) await throwApiError(response, "履歴の取得に失敗しました");
  const json = (await response.json()) as { data: TaskHistoryEntry[] };
  return json.data;
};

/** taskId が変わったタイミングで履歴を取得する */
export const useGetTaskHistory = (taskId: string | null): UseGetTaskHistoryReturn => {
  const [data, setData] = useState<TaskHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [version, setVersion] = useState<number>(0);

  useEffect(() => {
    if (!taskId) return;

    let cancelled = false;

    const load = async (): Promise<void> => {
      setIsLoading(true);
      try {
        const result = await fetchTaskHistory(taskId);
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
  }, [taskId, version]);

  const refetch = (): void => setVersion((v) => v + 1);

  return { data, isLoading, refetch };
};

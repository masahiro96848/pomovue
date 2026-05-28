"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { KanbanTask } from "@features/tasks/types/kanban";

export const useGetTasks = (goalId: string) => {
  const fetcher = useCallback(async (): Promise<KanbanTask[]> => {
    const response = await fetch(`${API_ROUTES.tasks.list}?goalId=${goalId}`);
    if (!response.ok) await throwApiError(response, "タスクの取得に失敗しました");
    const json = (await response.json()) as { data: KanbanTask[] };
    return json.data;
  }, [goalId]);

  return useQuery<KanbanTask[]>({ fetcher, initialData: [], deps: [goalId] });
};

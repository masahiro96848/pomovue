"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

import type { KanbanTask } from "../../types/kanban";

export const fetchKanbanTasks = async (
  weekStart: string,
  weekEnd: string,
  today: string,
): Promise<KanbanTask[]> => {
  const params = new URLSearchParams({ weekStart, weekEnd, today });
  const response = await fetch(`${API_ROUTES.tasks.kanban}?${params}`);

  if (!response.ok) {
    await throwApiError(response, "タスクの取得に失敗しました");
  }

  const json = (await response.json()) as { data: KanbanTask[] };
  return json.data;
};

export const useGetKanbanTasks = (weekStart: string, weekEnd: string, today: string) => {
  const fetcher = useCallback(async (): Promise<KanbanTask[]> => {
    return fetchKanbanTasks(weekStart, weekEnd, today);
  }, [weekStart, weekEnd, today]);

  return useQuery<KanbanTask[]>({
    fetcher,
    initialData: [],
    deps: [weekStart, weekEnd, today],
  });
};

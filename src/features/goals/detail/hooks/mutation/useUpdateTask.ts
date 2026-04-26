"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export async function updateTask(id: string, input: Record<string, unknown>): Promise<void> {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "タスクの更新に失敗しました");
}

export function useUpdateTask() {
  const execute = useCallback(async (id: string, input: Record<string, unknown>) => {
    const response = await fetch(API_ROUTES.tasks.detail(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "タスクの更新に失敗しました");
  }, []);

  return { execute };
}

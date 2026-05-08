"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";
import { type UpdateTaskInput } from "@external/dto/task/task.dto";

import { throwApiError } from "@lib/api-client";

export const updateTask = async (id: string, input: UpdateTaskInput): Promise<void> => {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "タスクの更新に失敗しました");
};

export const useUpdateTask = () => {
  const execute = useCallback(async (id: string, input: UpdateTaskInput): Promise<void> => {
    const response = await fetch(API_ROUTES.tasks.detail(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "タスクの更新に失敗しました");
  }, []);

  return { execute };
};

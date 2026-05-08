"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const deleteTask = async (id: string): Promise<void> => {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "DELETE",
  });
  if (!response.ok) await throwApiError(response, "タスクの削除に失敗しました");
};

export const useDeleteTask = () => {
  const execute = useCallback(async (id: string) => {
    const response = await fetch(API_ROUTES.tasks.detail(id), {
      method: "DELETE",
    });
    if (!response.ok) await throwApiError(response, "タスクの削除に失敗しました");
  }, []);

  return { execute };
};

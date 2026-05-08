"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { CreateTaskInput } from "@external/dto/task/task.dto";

export const createTask = async (input: CreateTaskInput): Promise<void> => {
  const response = await fetch(API_ROUTES.tasks.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "タスクの作成に失敗しました");
};

export const useCreateTask = () => {
  const execute = useCallback(async (input: CreateTaskInput) => {
    const response = await fetch(API_ROUTES.tasks.list, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) await throwApiError(response, "タスクの作成に失敗しました");
  }, []);

  return { execute };
};

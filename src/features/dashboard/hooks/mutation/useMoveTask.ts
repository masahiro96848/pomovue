"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { KanbanColumnId } from "../../types/dashboard";

type MoveTaskPayload = {
  scheduledDate?: string | null;
  scheduledStartTime?: string | null;
  scheduledEndTime?: string | null;
  addedToTodayAt?: string | null;
  status?: "todo" | "in_progress" | "done";
};

export function buildMovePayload(
  columnId: KanbanColumnId,
  weekDates: Record<string, string>,
  nextMonday: string,
): MoveTaskPayload {
  if (columnId === "done") {
    return { status: "done" };
  }

  if (columnId === "today") {
    return {
      addedToTodayAt: new Date().toISOString(),
      status: "todo",
    };
  }

  if (columnId === "unassigned") {
    return {
      scheduledDate: null,
      addedToTodayAt: null,
      status: "todo",
    };
  }

  if (columnId === "next_week") {
    return {
      scheduledDate: nextMonday,
      addedToTodayAt: null,
      status: "todo",
    };
  }

  // 曜日カラムの場合
  return {
    scheduledDate: weekDates[columnId] ?? null,
    addedToTodayAt: null,
    status: "todo",
  };
}

export async function moveTask(id: string, payload: MoveTaskPayload): Promise<void> {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) await throwApiError(response, "タスクの移動に失敗しました");
}

export function useMoveTask() {
  const execute = useCallback(async (id: string, payload: MoveTaskPayload) => {
    await moveTask(id, payload);
  }, []);

  return { execute };
}

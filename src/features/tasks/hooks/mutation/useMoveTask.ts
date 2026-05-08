"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { COLUMN_ID, TASK_STATUS } from "../../constants";

import type { KanbanColumnId } from "../../types/kanban";

type MoveTaskPayload = {
  scheduledDate?: string | null;
  scheduledStartTime?: string | null;
  scheduledEndTime?: string | null;
  addedToTodayAt?: string | null;
  status?: (typeof TASK_STATUS)[keyof typeof TASK_STATUS];
};

export const buildMovePayload = (
  columnId: KanbanColumnId,
  weekDates: Record<string, string>,
  nextMonday: string,
): MoveTaskPayload => {
  if (columnId === COLUMN_ID.DONE) {
    return { status: TASK_STATUS.DONE };
  }

  if (columnId === COLUMN_ID.TODAY) {
    return {
      addedToTodayAt: new Date().toISOString(),
      status: TASK_STATUS.TODO,
    };
  }

  if (columnId === COLUMN_ID.UNASSIGNED) {
    return {
      scheduledDate: null,
      addedToTodayAt: null,
      status: TASK_STATUS.TODO,
    };
  }

  if (columnId === COLUMN_ID.NEXT_WEEK) {
    return {
      scheduledDate: nextMonday,
      addedToTodayAt: null,
      status: TASK_STATUS.TODO,
    };
  }

  // 曜日カラムの場合
  return {
    scheduledDate: weekDates[columnId] ?? null,
    addedToTodayAt: null,
    status: TASK_STATUS.TODO,
  };
};

export const moveTask = async (id: string, payload: MoveTaskPayload): Promise<void> => {
  const response = await fetch(API_ROUTES.tasks.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) await throwApiError(response, "タスクの移動に失敗しました");
};

export const useMoveTask = () => {
  const execute = useCallback(async (id: string, payload: MoveTaskPayload) => {
    await moveTask(id, payload);
  }, []);

  return { execute };
};

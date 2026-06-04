import { useState } from "react";

import type { components } from "@external/api-client/generated/types";
import type { CalendarTask } from "../../shared/types";
import type { TaskFormResult } from "../ui/TaskFormModal";

type TaskCreate = components["schemas"]["TaskCreate"];
type TaskUpdate = components["schemas"]["TaskUpdate"];

type FormState = {
  open: boolean;
  defaultDate?: string;
  defaultStartHourMinute?: string;
};

type Params = {
  tasks: CalendarTask[];
  onCreate: (input: TaskCreate) => void;
  onUpdate: (id: string, input: TaskUpdate) => void;
  onDelete: (id: string) => void;
};

const CLOSED_FORM: FormState = { open: false };

// ドロワーが送る partial（指定されたキーのみ存在）を TaskUpdate へ写す。null はクリア、未指定キーは据え置き。
const UPDATE_KEYS = [
  "title",
  "description",
  "goalId",
  "priority",
  "status",
  "scheduledDate",
  "scheduledStartTime",
  "scheduledEndTime",
  "estimatedPomodoros",
] as const;

const toUpdateFromPartial = (partial: Partial<CalendarTask>): TaskUpdate => {
  const input: TaskUpdate = {};
  for (const key of UPDATE_KEYS) {
    if (key in partial) (input as Record<string, unknown>)[key] = partial[key];
  }
  return input;
};

const toCreateInput = (result: TaskFormResult): TaskCreate => {
  const input: TaskCreate = { title: result.title };
  if (result.description !== null) input.description = result.description;
  if (result.goalId !== null) input.goalId = result.goalId;
  if (result.priority !== null) input.priority = result.priority;
  if (result.scheduledDate !== null) input.scheduledDate = result.scheduledDate;
  if (result.scheduledStartTime !== null) input.scheduledStartTime = result.scheduledStartTime;
  if (result.scheduledEndTime !== null) input.scheduledEndTime = result.scheduledEndTime;
  if (result.estimatedPomodoros !== null) input.estimatedPomodoros = result.estimatedPomodoros;
  return input;
};

/**
 * Today カレンダーの詳細ドロワー / 作成・編集モーダルの開閉と CRUD 呼び出しを集約する。
 * 表示データは props の tasks（API キャッシュ由来）を参照し、detailTask は id から導出して同期させる。
 */
export const useTaskEditor = ({ tasks, onCreate, onUpdate, onDelete }: Params) => {
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [formState, setFormState] = useState<FormState>(CLOSED_FORM);

  const detailTask = detailTaskId ? (tasks.find((task) => task.id === detailTaskId) ?? null) : null;

  const openDetail = (task: CalendarTask): void => {
    setDetailTaskId(task.id);
    setIsDetailOpen(true);
  };

  const closeDetail = (): void => setIsDetailOpen(false);

  const openCreate = (dateStr: string, startHourMinute: string): void => {
    setFormState({ open: true, defaultDate: dateStr, defaultStartHourMinute: startHourMinute });
  };

  // インボックス追加: 日付/時刻の初期値なしで作成フォームを開く。
  // 時刻を空のまま保存すると scheduledStartTime が null になりインボックスへ入る。
  const openCreateBlank = (): void => {
    setFormState({ open: true });
  };

  const closeForm = (): void => setFormState((prev) => ({ ...prev, open: false }));

  const updateField = (taskId: string, partial: Partial<CalendarTask>): void => {
    onUpdate(taskId, toUpdateFromPartial(partial));
  };

  const toggleStatus = (taskId: string): void => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    onUpdate(taskId, { status: task.status === "done" ? "todo" : "done" });
  };

  const deleteTask = (taskId: string): void => {
    onDelete(taskId);
    setIsDetailOpen(false);
  };

  const submitForm = (result: TaskFormResult): void => {
    onCreate(toCreateInput(result));
    closeForm();
  };

  return {
    detailTask,
    isDetailOpen,
    formState,
    openDetail,
    closeDetail,
    openCreate,
    openCreateBlank,
    closeForm,
    updateField,
    toggleStatus,
    deleteTask,
    submitForm,
  };
};

export type UseTaskEditorReturn = ReturnType<typeof useTaskEditor>;

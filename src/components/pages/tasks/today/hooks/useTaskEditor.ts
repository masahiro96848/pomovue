import { useState } from "react";

import type { Dispatch, SetStateAction } from "react";
import type { CalendarTask, TaskGoal } from "../../shared/types";
import type { TaskFormResult } from "../ui/TaskFormModal";

type FormState = {
  open: boolean;
  mode: "create" | "edit";
  task: CalendarTask | null;
  defaultDate?: string;
  defaultStartHourMinute?: string;
};

type Params = {
  goals: TaskGoal[];
  setTasks: Dispatch<SetStateAction<CalendarTask[]>>;
};

const CLOSED_FORM: FormState = { open: false, mode: "create", task: null };

/**
 * Today カレンダーの詳細ドロワー / 作成・編集モーダルの開閉とローカル CRUD を集約する。
 * Phase 3 は API 未接続のため、tasks（モック。予定済み + インボックス）の state を直接更新する。
 */
export const useTaskEditor = ({ goals, setTasks }: Params) => {
  const [detailTask, setDetailTask] = useState<CalendarTask | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [formState, setFormState] = useState<FormState>(CLOSED_FORM);

  const resolveGoal = (goalId: string | null): TaskGoal | null =>
    goalId ? (goals.find((g) => g.id === goalId) ?? null) : null;

  const applyPartial = (task: CalendarTask, partial: Partial<CalendarTask>): CalendarTask => {
    const next = { ...task, ...partial };
    if ("goalId" in partial) next.goal = resolveGoal(next.goalId);
    return next;
  };

  const openDetail = (task: CalendarTask): void => {
    setDetailTask(task);
    setIsDetailOpen(true);
  };

  const closeDetail = (): void => setIsDetailOpen(false);

  const openCreate = (dateStr: string, startHourMinute: string): void => {
    setFormState({
      open: true,
      mode: "create",
      task: null,
      defaultDate: dateStr,
      defaultStartHourMinute: startHourMinute,
    });
  };

  // インボックス追加: 日付/時刻の初期値なしで作成フォームを開く。
  // 時刻を空のまま保存すると scheduledStartTime が null になりインボックスへ入る。
  const openCreateBlank = (): void => {
    setFormState({ open: true, mode: "create", task: null });
  };

  const openEdit = (task: CalendarTask): void => {
    setIsDetailOpen(false);
    setFormState({ open: true, mode: "edit", task });
  };

  const closeForm = (): void => setFormState((prev) => ({ ...prev, open: false }));

  const updateField = (taskId: string, partial: Partial<CalendarTask>): void => {
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? applyPartial(task, partial) : task)),
    );
    setDetailTask((prev) => (prev && prev.id === taskId ? applyPartial(prev, partial) : prev));
  };

  const toggleStatus = (taskId: string): void => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, status: task.status === "done" ? "todo" : "done" } : task,
      ),
    );
    setDetailTask((prev) =>
      prev && prev.id === taskId
        ? { ...prev, status: prev.status === "done" ? "todo" : "done" }
        : prev,
    );
  };

  const deleteTask = (taskId: string): void => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
    setIsDetailOpen(false);
  };

  const submitForm = (result: TaskFormResult): void => {
    if (formState.mode === "edit" && formState.task) {
      updateField(formState.task.id, {
        title: result.title,
        description: result.description,
        goalId: result.goalId,
        priority: result.priority,
        scheduledDate: result.scheduledDate,
        scheduledStartTime: result.scheduledStartTime,
        scheduledEndTime: result.scheduledEndTime,
        estimatedPomodoros: result.estimatedPomodoros,
      });
      closeForm();
      return;
    }

    const newTask: CalendarTask = {
      id: crypto.randomUUID(),
      title: result.title,
      description: result.description,
      status: "todo",
      priority: result.priority,
      goalId: result.goalId,
      scheduledDate: result.scheduledDate,
      scheduledStartTime: result.scheduledStartTime,
      scheduledEndTime: result.scheduledEndTime,
      estimatedPomodoros: result.estimatedPomodoros,
      addedToTodayAt: new Date().toISOString(),
      goal: resolveGoal(result.goalId),
      pomodoroCount: 0,
      totalMinutes: 0,
    };
    setTasks((prev) => [...prev, newTask]);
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
    openEdit,
    closeForm,
    updateField,
    toggleStatus,
    deleteTask,
    submitForm,
  };
};

export type UseTaskEditorReturn = ReturnType<typeof useTaskEditor>;

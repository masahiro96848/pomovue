"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { API_ROUTES } from "@constants/api-routes";

import { createTask } from "@features/goals/detail/hooks/mutation/useCreateTask";
import { deleteTask } from "@features/goals/detail/hooks/mutation/useDeleteTask";
import { updateTask } from "@features/goals/detail/hooks/mutation/useUpdateTask";
import { fetchGoals } from "@features/goals/list/hooks/query/useGetGoals";
import { usePomodoro } from "@features/pomodoro-timer/hooks/usePomodoro";
import { getActivePomodoroTaskId } from "@features/pomodoro-timer/lib/pomodoro-storage";
import { COLUMN_ID } from "@features/tasks/constants";
import {
  CALENDAR_VIEW_MODE,
  FEW_DAYS_COUNT,
  type CalendarViewMode,
} from "@features/tasks/constants/time-grid";
import { fetchKanbanTasks } from "@features/tasks/hooks/query/useGetKanbanTasks";
import { getWeekDateStrings } from "@features/tasks/hooks/useWeekKanban";
import { addDaysToDateString } from "@features/tasks/lib/time-grid";

import { showErrorToast, throwApiError } from "@lib/api-client";

import { toDateString } from "@shared/lib/date";

import { TasksPresenter } from "./TasksPresenter";

import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { GoalTreeItem } from "@features/tasks/types/goal-tree";
import type { KanbanTask } from "@features/tasks/types/kanban";

const fetchGoalTree = async (): Promise<GoalTreeItem[]> => {
  const response = await fetch(API_ROUTES.goals.tree);
  if (!response.ok) await throwApiError(response, "ゴールツリーの取得に失敗しました");
  const json = (await response.json()) as { data: GoalTreeItem[] };
  return json.data;
};

export const TasksContainer = () => {
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [goals, setGoals] = useState<GoalTreeItem[]>([]);
  const [goalsForForm, setGoalsForForm] = useState<Goal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(CALENDAR_VIEW_MODE.TODAY);
  const [anchorDate, setAnchorDate] = useState<string>(() => toDateString(new Date()));

  const [detailTask, setDetailTask] = useState<KanbanTask | null>(null);
  const [editingTask, setEditingTask] = useState<KanbanTask | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalKey, setModalKey] = useState<number>(0);

  const todayStr = useMemo(() => toDateString(new Date()), []);
  const { onSessionComplete } = usePomodoro();

  const loadTasks = useCallback(async (): Promise<void> => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    const weekStart = dateStrings[COLUMN_ID.MON] ?? "";
    const weekEnd = dateStrings[COLUMN_ID.SUN] ?? "";

    const fetchedTasks = await fetchKanbanTasks(weekStart, weekEnd, todayStr);
    setTasks(fetchedTasks);
  }, [todayStr]);

  const loadGoalsTree = useCallback(async (): Promise<void> => {
    const fetchedGoals = await fetchGoalTree();
    setGoals(fetchedGoals);
  }, []);

  const loadGoalsForForm = useCallback(async (): Promise<void> => {
    const goalsData = await fetchGoals("active");
    setGoalsForForm(goalsData);
  }, []);

  useEffect(() => {
    const init = async (): Promise<void> => {
      try {
        await Promise.all([loadTasks(), loadGoalsTree()]);
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [loadTasks, loadGoalsTree]);

  useEffect(() => {
    return onSessionComplete(() => {
      void loadTasks();
    });
  }, [onSessionComplete, loadTasks]);

  const visibleDateStrings = useMemo<string[]>(() => {
    if (viewMode === CALENDAR_VIEW_MODE.TODAY) return [anchorDate];
    return Array.from({ length: FEW_DAYS_COUNT }, (_, i) => addDaysToDateString(anchorDate, i));
  }, [viewMode, anchorDate]);

  const tasksByDate = useMemo<Record<string, KanbanTask[]>>(() => {
    const map: Record<string, KanbanTask[]> = {};
    for (const dateStr of visibleDateStrings) map[dateStr] = [];

    for (const task of tasks) {
      if (task.status === "done") continue;
      if (task.scheduledStartTime === null) continue;

      const taskDate = task.scheduledDate?.slice(0, 10);
      if (taskDate && map[taskDate] !== undefined) {
        map[taskDate].push(task);
      }
    }

    return map;
  }, [tasks, visibleDateStrings]);

  const inboxTasks = useMemo<KanbanTask[]>(() => {
    return tasks.filter(
      (task) =>
        task.status !== "done" && task.scheduledDate === null && task.scheduledStartTime === null,
    );
  }, [tasks]);

  const handlePrev = useCallback((): void => {
    const step = viewMode === CALENDAR_VIEW_MODE.TODAY ? 1 : FEW_DAYS_COUNT;
    setAnchorDate((prev) => addDaysToDateString(prev, -step));
  }, [viewMode]);

  const handleNext = useCallback((): void => {
    const step = viewMode === CALENDAR_VIEW_MODE.TODAY ? 1 : FEW_DAYS_COUNT;
    setAnchorDate((prev) => addDaysToDateString(prev, step));
  }, [viewMode]);

  const handleJumpToToday = useCallback((): void => {
    setAnchorDate(todayStr);
  }, [todayStr]);

  const handleTaskClick = useCallback((task: KanbanTask): void => {
    setDetailTask(task);
  }, []);

  const handleCloseDetail = useCallback((): void => {
    setDetailTask(null);
  }, []);

  const handleEditFromDetail = useCallback((): void => {
    if (!detailTask) return;
    setEditingTask(detailTask);
    setModalKey((k) => k + 1);
    setModalOpen(true);
    setDetailTask(null);
    void loadGoalsForForm();
  }, [detailTask, loadGoalsForForm]);

  const handleToggleTaskStatus = useCallback(
    async (taskId: string): Promise<void> => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextStatus = target.status === "done" ? "todo" : "done";

      try {
        await updateTask(taskId, { status: nextStatus });
        toast.success(nextStatus === "done" ? "完了にしました" : "未完了に戻しました");
        await loadTasks();
        setDetailTask(null);
      } catch (e: unknown) {
        showErrorToast(e, "タスクの更新に失敗しました");
      }
    },
    [tasks, loadTasks],
  );

  const handleDeleteTask = useCallback(
    async (taskId: string): Promise<void> => {
      if (getActivePomodoroTaskId() === taskId) {
        toast.error("ポモドーロ実行中のタスクは削除できません");
        return;
      }
      setDetailTask(null);
      try {
        await deleteTask(taskId);
        toast.success("タスクを削除しました");
        await loadTasks();
      } catch (e: unknown) {
        showErrorToast(e, "タスクの削除に失敗しました");
      }
    },
    [loadTasks],
  );

  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [pendingSlotStart, setPendingSlotStart] = useState<{
    dateStr: string;
    startHourMinute: string;
  } | null>(null);

  const handleSubmitTask = useCallback(
    async (formData: UpdateTaskInput, keepOpen?: boolean): Promise<void> => {
      try {
        if (editingTask) {
          await updateTask(editingTask.id, formData);
          toast.success("タスクを更新しました");
        } else {
          await createTask(formData as CreateTaskInput);
          toast.success("タスクを作成しました");
        }
        if (!keepOpen) {
          setModalOpen(false);
          setEditingTask(null);
          setPendingSlotStart(null);
        }
        await loadTasks();
      } catch (e: unknown) {
        showErrorToast(
          e,
          editingTask ? "タスクの更新に失敗しました" : "タスクの作成に失敗しました",
        );
      }
    },
    [editingTask, loadTasks],
  );

  const handleCloseModal = useCallback((): void => {
    setModalOpen(false);
    setEditingTask(null);
    setPendingSlotStart(null);
  }, []);

  const handleMoveTask = useCallback(
    async (taskId: string, newDateStr: string, newStartHourMinute: string): Promise<void> => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;

      const oldStart = target.scheduledStartTime ? new Date(target.scheduledStartTime) : null;
      const oldEnd = target.scheduledEndTime ? new Date(target.scheduledEndTime) : null;
      const durationMs =
        oldStart && oldEnd ? oldEnd.getTime() - oldStart.getTime() : 30 * 60 * 1000;

      const newStart = new Date(`${newDateStr}T${newStartHourMinute}:00`);
      const newEnd = new Date(newStart.getTime() + durationMs);
      const newScheduledDateIso = `${newDateStr}T00:00:00.000Z`;

      const sameTime =
        target.scheduledStartTime === newStart.toISOString() &&
        target.scheduledEndTime === newEnd.toISOString();
      if (sameTime) return;

      const prevTasks = tasks;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                scheduledDate: newScheduledDateIso,
                scheduledStartTime: newStart.toISOString(),
                scheduledEndTime: newEnd.toISOString(),
              }
            : t,
        ),
      );

      try {
        await updateTask(taskId, {
          scheduledDate: newDateStr,
          scheduledStartTime: newStart.toISOString(),
          scheduledEndTime: newEnd.toISOString(),
        });
      } catch (e: unknown) {
        setTasks(prevTasks);
        showErrorToast(e, "タスクの移動に失敗しました");
      }
    },
    [tasks],
  );

  const handleClickSlot = useCallback(
    (dateStr: string, startHourMinute: string): void => {
      setEditingTask(null);
      setDefaultScheduledDate(dateStr);
      setPendingSlotStart({ dateStr, startHourMinute });
      setModalKey((k) => k + 1);
      setModalOpen(true);
      void loadGoalsForForm();
    },
    [loadGoalsForForm],
  );

  return (
    <TasksPresenter
      loading={loading}
      viewMode={viewMode}
      onChangeViewMode={setViewMode}
      anchorDate={anchorDate}
      todayStr={todayStr}
      visibleDateStrings={visibleDateStrings}
      tasksByDate={tasksByDate}
      inboxTasks={inboxTasks}
      goals={goals}
      onPrev={handlePrev}
      onNext={handleNext}
      onJumpToToday={handleJumpToToday}
      onTaskClick={handleTaskClick}
      onClickSlot={handleClickSlot}
      onMoveTask={handleMoveTask}
      defaultScheduledDate={defaultScheduledDate}
      defaultStartHourMinute={pendingSlotStart?.startHourMinute}
      detailTask={detailTask}
      onCloseDetail={handleCloseDetail}
      onEditFromDetail={handleEditFromDetail}
      onToggleTaskStatus={handleToggleTaskStatus}
      onDeleteTask={handleDeleteTask}
      goalsForForm={goalsForForm}
      modalOpen={modalOpen}
      modalKey={modalKey}
      editingTask={editingTask}
      onSubmitTask={handleSubmitTask}
      onCloseModal={handleCloseModal}
    />
  );
};

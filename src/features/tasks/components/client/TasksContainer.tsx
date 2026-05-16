"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { createTask } from "@features/goals/detail/hooks/mutation/useCreateTask";
import { deleteTask } from "@features/goals/detail/hooks/mutation/useDeleteTask";
import { updateTask } from "@features/goals/detail/hooks/mutation/useUpdateTask";
import { fetchGoals } from "@features/goals/list/hooks/query/useGetGoals";
import { usePomodoro } from "@features/pomodoro-timer/hooks/usePomodoro";
import { getActivePomodoroTaskId } from "@features/pomodoro-timer/lib/pomodoro-storage";
import { COLUMN_ID } from "@features/tasks/constants";
import { useTaskMove } from "@features/tasks/hooks/mutation/useTaskMove";
import { fetchKanbanTasks } from "@features/tasks/hooks/query/useGetKanbanTasks";
import { useGetReviewReadiness } from "@features/tasks/hooks/query/useGetReviewReadiness";

import { useTodayKanban } from "@features/tasks/hooks/useTodayKanban";
import { getWeekDateStrings, useWeekKanban } from "@features/tasks/hooks/useWeekKanban";
import { toDateString } from "@shared/lib/date";

import { showErrorToast } from "@lib/api-client";
import {
  SIDEBAR_COLLAPSE_EVENT,
  SIDEBAR_RESTORE_EVENT,
} from "@shared/components/layouts/sidebar/SidebarContainer";

import { TasksPresenter } from "./TasksPresenter";

import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanColumnId, KanbanTask, KanbanViewMode } from "@features/tasks/types/kanban";

export const TasksContainer = () => {
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<KanbanViewMode>("today");
  const viewModeRef = useRef<KanbanViewMode>("today");

  const handleChangeViewMode = useCallback((mode: KanbanViewMode): void => {
    setViewMode(mode);
    viewModeRef.current = mode;
    if (mode === "week") {
      window.dispatchEvent(new Event(SIDEBAR_COLLAPSE_EVENT));
    } else {
      window.dispatchEvent(new Event(SIDEBAR_RESTORE_EVENT));
    }
  }, []);

  useEffect(() => {
    return () => {
      if (viewModeRef.current === "week") {
        window.dispatchEvent(new Event(SIDEBAR_RESTORE_EVENT));
      }
    };
  }, []);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<KanbanTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState<number>(0);
  const [detailTask, setDetailTask] = useState<KanbanTask | null>(null);
  const [goalsDrawerOpen, setGoalsDrawerOpen] = useState<boolean>(false);

  const todayColumns = useTodayKanban(tasks);
  const weekColumns = useWeekKanban(tasks);
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const { onSessionComplete } = usePomodoro();
  const { isVisible: isBannerVisible, dismiss: dismissBanner } = useGetReviewReadiness();

  // カラムID → 日付のマップ（Today / Week 両方で使用）
  const columnDateMap = useMemo((): Record<string, string | undefined> => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    return {
      ...dateStrings,
      [COLUMN_ID.TODAY]: todayStr,
    };
  }, [todayStr]);

  const loadTasks = useCallback(async () => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    const todayLocal = toDateString(today);

    const weekStart = dateStrings[COLUMN_ID.MON] ?? "";
    const weekEnd = dateStrings[COLUMN_ID.SUN] ?? "";

    const fetched = await fetchKanbanTasks(weekStart, weekEnd, todayLocal);
    setTasks(fetched);
  }, []);

  const loadGoals = useCallback(async () => {
    const goalsData = await fetchGoals("active");
    setGoals(goalsData);
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([loadTasks(), loadGoals()]);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [loadTasks, loadGoals]);

  useEffect(() => {
    return onSessionComplete(() => {
      loadTasks();
    });
  }, [onSessionComplete, loadTasks]);

  const { handleMoveTask, handleToggleTaskStatus } = useTaskMove({
    tasks,
    setTasks,
    columnDateMap,
    loadTasks,
  });

  const handleTaskClick = useCallback((task: KanbanTask) => {
    setDetailTask(task);
  }, []);

  const handleEditFromDetail = (): void => {
    if (!detailTask) return;
    setEditingTask(detailTask);
    setDefaultScheduledDate(undefined);
    setModalKey((k) => k + 1);
    setModalOpen(true);
    setDetailTask(null);
    void loadGoals();
  };

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      if (getActivePomodoroTaskId() === taskId) {
        toast.error("ポモドーロ実行中のタスクは削除できません");
        return;
      }
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setDetailTask(null);
      try {
        await deleteTask(taskId);
        toast.success("タスクを削除しました");
      } catch (e: unknown) {
        showErrorToast(e, "タスクの削除に失敗しました");
        await loadTasks();
      }
    },
    [loadTasks],
  );

  const handleAddTask = useCallback(
    (columnId: KanbanColumnId) => {
      setEditingTask(null);

      if (columnId === COLUMN_ID.DONE) {
        setDefaultScheduledDate(undefined);
      } else {
        setDefaultScheduledDate(columnDateMap[columnId]);
      }

      setModalKey((k) => k + 1);
      setModalOpen(true);
      void loadGoals();
    },
    [columnDateMap, loadGoals],
  );

  const handleSubmit = async (formData: UpdateTaskInput, keepOpen?: boolean): Promise<void> => {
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
      }
      await loadTasks();
    } catch (e: unknown) {
      showErrorToast(e, editingTask ? "タスクの更新に失敗しました" : "タスクの作成に失敗しました");
    }
  };

  const handleCloseModal = (): void => {
    setModalOpen(false);
    setEditingTask(null);
    setDefaultScheduledDate(undefined);
  };

  const handleCloseDetail = (): void => {
    setDetailTask(null);
  };

  const handleAddTaskToWeek = useCallback(
    async (taskId: string, scheduledDate: string) => {
      try {
        await updateTask(taskId, { scheduledDate });
        toast.success("Week に追加しました");
        await loadTasks();
      } catch (e: unknown) {
        showErrorToast(e, "タスクの更新に失敗しました");
      }
    },
    [loadTasks],
  );

  return (
    <TasksPresenter
      loading={loading}
      viewMode={viewMode}
      onChangeViewMode={handleChangeViewMode}
      todayColumns={todayColumns}
      weekColumns={weekColumns}
      todayStr={todayStr}
      goals={goals}
      modalOpen={modalOpen}
      modalKey={modalKey}
      editingTask={editingTask}
      defaultScheduledDate={defaultScheduledDate}
      detailTask={detailTask}
      isBannerVisible={isBannerVisible}
      onMoveTask={handleMoveTask}
      onToggleTaskStatus={handleToggleTaskStatus}
      onTaskClick={handleTaskClick}
      onAddTask={handleAddTask}
      onEditFromDetail={handleEditFromDetail}
      onDeleteTask={handleDeleteTask}
      onSubmitTask={handleSubmit}
      onCloseModal={handleCloseModal}
      onCloseDetail={handleCloseDetail}
      onDismissBanner={dismissBanner}
      goalsDrawerOpen={goalsDrawerOpen}
      onOpenGoalsDrawer={() => setGoalsDrawerOpen(true)}
      onCloseGoalsDrawer={() => setGoalsDrawerOpen(false)}
      onAddTaskToWeek={handleAddTaskToWeek}
    />
  );
};

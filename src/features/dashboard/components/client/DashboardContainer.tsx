"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { TASK_STATUS } from "@features/dashboard/constants";
import { moveTask } from "@features/dashboard/hooks/mutation/useMoveTask";
import { fetchDashboardTasks } from "@features/dashboard/hooks/query/useGetDashboardTasks";
import { getWeekDateStrings } from "@features/dashboard/hooks/useKanbanColumns";
import { useWeeklyKanban } from "@features/dashboard/hooks/useWeeklyKanban";
import { createTask } from "@features/goals/detail/hooks/mutation/useCreateTask";
import { deleteTask } from "@features/goals/detail/hooks/mutation/useDeleteTask";
import { updateTask } from "@features/goals/detail/hooks/mutation/useUpdateTask";
import { fetchGoals } from "@features/goals/list/hooks/query/useGetGoals";
import { usePomodoro } from "@features/pomodoroTimer/hooks/usePomodoro";
import { getActivePomodoroTaskId } from "@features/pomodoroTimer/lib/pomodoro-storage";
import { toDateString } from "@shared/lib/date";

import { showErrorToast } from "@lib/api-client";

import { DashboardPresenter } from "./DashboardPresenter";

import type { CreateTaskInput } from "@external/dto/task/task.dto";
import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types/dashboard";
import type { Goal } from "@features/goals/list/types/goal";

export function DashboardContainer() {
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState(0);
  const [detailTask, setDetailTask] = useState<DashboardTask | null>(null);

  const columns = useWeeklyKanban(tasks);
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const { weekStart, weekEnd } = useMemo(() => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    return { weekStart: dateStrings["mon"]!, weekEnd: dateStrings["sun"]! };
  }, []);
  const { onSessionComplete } = usePomodoro();

  const columnDateMap = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    for (const col of columns) {
      map[col.id] = col.dateStr;
    }
    return map;
  }, [columns]);

  const loadTasks = useCallback(async () => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    const todayLocal = toDateString(today);

    const weekStart = dateStrings["mon"]!;
    const weekEnd = dateStrings["sun"]!;

    const fetched = await fetchDashboardTasks(weekStart, weekEnd, todayLocal);
    setTasks(fetched);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const [, goalsData] = await Promise.all([loadTasks(), fetchGoals("active")]);
        setGoals(goalsData);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadTasks]);

  useEffect(() => {
    return onSessionComplete(() => {
      loadTasks();
    });
  }, [onSessionComplete, loadTasks]);

  const handleMoveTask = useCallback(
    async (taskId: string, toColumn: KanbanColumnId) => {
      type MovePayload = {
        status?: "todo" | "done";
        scheduledDate?: string | null;
        addedToTodayAt?: string | null;
      };

      let payload: MovePayload;

      if (toColumn === "done") {
        payload = { status: "done" };
      } else if (toColumn === "unassigned") {
        payload = { scheduledDate: null, addedToTodayAt: null, status: "todo" };
      } else {
        const dateStr = columnDateMap[toColumn];
        payload = { scheduledDate: dateStr ?? null, addedToTodayAt: null, status: "todo" };
      }

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            ...payload,
            ...(toColumn === "done"
              ? { completedAt: new Date().toISOString() }
              : { completedAt: null }),
          };
        }),
      );

      try {
        await moveTask(taskId, payload);
      } catch (e: unknown) {
        showErrorToast(e, "タスクの移動に失敗しました");
        await loadTasks();
      }
    },
    [columnDateMap, loadTasks],
  );

  const handleToggleTaskStatus = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      const isDone = task.status === TASK_STATUS.DONE;
      const newStatus = isDone ? TASK_STATUS.TODO : TASK_STATUS.DONE;

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return isDone
            ? { ...t, status: newStatus, completedAt: null }
            : { ...t, status: newStatus, completedAt: new Date().toISOString() };
        }),
      );

      try {
        await moveTask(taskId, { status: newStatus });
        if (newStatus === TASK_STATUS.DONE) {
          toast.success("タスクを完了にしました");
        }
      } catch (e: unknown) {
        showErrorToast(e, "ステータスの変更に失敗しました");
        await loadTasks();
      }
    },
    [tasks, loadTasks],
  );

  const handleTaskClick = useCallback((task: DashboardTask) => {
    setDetailTask(task);
  }, []);

  const handleEditFromDetail = () => {
    if (!detailTask) return;
    setEditingTask(detailTask);
    setDefaultScheduledDate(undefined);
    setModalKey((k) => k + 1);
    setModalOpen(true);
    setDetailTask(null);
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

      if (columnId === "unassigned" || columnId === "done") {
        setDefaultScheduledDate(undefined);
      } else {
        setDefaultScheduledDate(columnDateMap[columnId]);
      }

      setModalKey((k) => k + 1);
      setModalOpen(true);
    },
    [columnDateMap],
  );

  const handleSubmit = async (formData: CreateTaskInput, keepOpen?: boolean) => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, formData as unknown as Record<string, unknown>);
        toast.success("タスクを更新しました");
      } else {
        await createTask(formData);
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

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingTask(null);
    setDefaultScheduledDate(undefined);
  };

  const handleCloseDetail = () => {
    setDetailTask(null);
  };

  const todayColumn = columns.find((c) => c.isToday);
  const estimatedTotal = useMemo(
    () => (todayColumn?.tasks ?? []).reduce((sum, t) => sum + (t.estimatedPomodoros ?? 0), 0),
    [todayColumn],
  );

  return (
    <DashboardPresenter
      loading={loading}
      columns={columns}
      todayStr={todayStr}
      weekStart={weekStart}
      weekEnd={weekEnd}
      estimatedTotal={estimatedTotal}
      goals={goals}
      modalOpen={modalOpen}
      modalKey={modalKey}
      editingTask={editingTask}
      defaultScheduledDate={defaultScheduledDate}
      detailTask={detailTask}
      onMoveTask={handleMoveTask}
      onToggleTaskStatus={handleToggleTaskStatus}
      onTaskClick={handleTaskClick}
      onAddTask={handleAddTask}
      onEditFromDetail={handleEditFromDetail}
      onDeleteTask={handleDeleteTask}
      onSubmitTask={handleSubmit}
      onCloseModal={handleCloseModal}
      onCloseDetail={handleCloseDetail}
    />
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { COLUMN_ID, TASK_STATUS } from "@features/dashboard/constants";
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
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState<number>(0);
  const [detailTask, setDetailTask] = useState<DashboardTask | null>(null);

  const columns = useWeeklyKanban(tasks);
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const { weekStart, weekEnd } = useMemo(() => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    return {
      weekStart: dateStrings[COLUMN_ID.MON] ?? "",
      weekEnd: dateStrings[COLUMN_ID.SUN] ?? "",
    };
  }, []);
  const { onSessionComplete } = usePomodoro();

  // 楽観的更新のロールバック競合防止用カウンター
  const moveVersionRef = useRef<number>(0);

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

    const weekStart = dateStrings[COLUMN_ID.MON] ?? "";
    const weekEnd = dateStrings[COLUMN_ID.SUN] ?? "";

    const fetched = await fetchDashboardTasks(weekStart, weekEnd, todayLocal);
    setTasks(fetched);
  }, []);

  const loadGoals = useCallback(async () => {
    const goalsData = await fetchGoals("active");
    setGoals(goalsData);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        await Promise.all([loadTasks(), loadGoals()]);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadTasks, loadGoals]);

  useEffect(() => {
    return onSessionComplete(() => {
      loadTasks();
    });
  }, [onSessionComplete, loadTasks]);

  const handleMoveTask = useCallback(
    async (taskId: string, toColumn: KanbanColumnId) => {
      type MovePayload = {
        status?: typeof TASK_STATUS.TODO | typeof TASK_STATUS.DONE;
        scheduledDate?: string | null;
        addedToTodayAt?: string | null;
      };

      let payload: MovePayload;

      if (toColumn === COLUMN_ID.DONE) {
        payload = { status: TASK_STATUS.DONE };
      } else if (toColumn === COLUMN_ID.UNASSIGNED) {
        payload = { scheduledDate: null, addedToTodayAt: null, status: TASK_STATUS.TODO };
      } else {
        const dateStr = columnDateMap[toColumn];
        payload = {
          scheduledDate: dateStr ?? null,
          addedToTodayAt: null,
          status: TASK_STATUS.TODO,
        };
      }

      // 楽観的更新
      const version = ++moveVersionRef.current;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            ...payload,
            ...(toColumn === COLUMN_ID.DONE
              ? { completedAt: new Date().toISOString() }
              : { completedAt: null }),
          };
        }),
      );

      try {
        await moveTask(taskId, payload);
      } catch (e: unknown) {
        showErrorToast(e, "タスクの移動に失敗しました");
        // 後続の操作が発生していなければロールバック
        if (moveVersionRef.current === version) {
          await loadTasks();
        }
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

      const version = ++moveVersionRef.current;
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
          toast.success("タスクを完了しました");
        }
      } catch (e: unknown) {
        showErrorToast(e, "ステータスの変更に失敗しました");
        if (moveVersionRef.current === version) {
          await loadTasks();
        }
      }
    },
    [tasks, loadTasks],
  );

  const handleTaskClick = useCallback((task: DashboardTask) => {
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

      if (columnId === COLUMN_ID.UNASSIGNED || columnId === COLUMN_ID.DONE) {
        setDefaultScheduledDate(undefined);
      } else {
        setDefaultScheduledDate(columnDateMap[columnId]);
      }

      setModalKey((k) => k + 1);
      setModalOpen(true);
      // モーダルオープン時にゴール一覧を最新化
      void loadGoals();
    },
    [columnDateMap, loadGoals],
  );

  const handleSubmit = async (formData: CreateTaskInput, keepOpen?: boolean): Promise<void> => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, formData);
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

  const handleCloseModal = (): void => {
    setModalOpen(false);
    setEditingTask(null);
    setDefaultScheduledDate(undefined);
  };

  const handleCloseDetail = (): void => {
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

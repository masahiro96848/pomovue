"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { DashboardTaskFormModal } from "@features/dashboard/components/DashboardTaskFormModal";
import { TaskDetailPopover } from "@features/dashboard/components/TaskDetailPopover";
import { TodayPomodoroProgress } from "@features/dashboard/components/TodayPomodoroProgress";
import { WeeklyGoalProgress } from "@features/dashboard/components/WeeklyGoalProgress";
import { fetchDashboardTasks } from "@features/dashboard/fetchers/fetchDashboardTasks";
import { moveTask } from "@features/dashboard/fetchers/moveTask";
import { getWeekDateStrings, toLocalDateString } from "@features/dashboard/hooks/useKanbanColumns";
import { createTask } from "@features/goals/fetchers/createTask";
import { deleteTask } from "@features/goals/fetchers/deleteTask";
import { fetchGoals } from "@features/goals/fetchers/fetchGoals";
import { updateTask } from "@features/goals/fetchers/updateTask";
import { StreakBadge } from "@features/insights/components/StreakBadge";
import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { WeeklyKanbanBoard } from "./WeeklyKanbanBoard";
import { useWeeklyKanban } from "../hooks/useWeeklyKanban";

import type { CreateTaskInput } from "@external/dto/task/task.dto";
import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types/dashboard";
import type { Goal } from "@features/goals/types/goal";

export function WeeklyPlanningContent() {
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState(0);
  const [detailTask, setDetailTask] = useState<DashboardTask | null>(null);

  const columns = useWeeklyKanban(tasks);
  const todayStr = useMemo(() => toLocalDateString(new Date()), []);
  const { weekStart, weekEnd } = useMemo(() => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    return { weekStart: dateStrings["mon"]!, weekEnd: dateStrings["sun"]! };
  }, []);
  const { onSessionComplete } = usePomodoro();

  // Build a map of columnId → dateStr from columns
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
    const todayLocal = toLocalDateString(today);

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
      } catch {
        toast.error("タスクの移動に失敗しました");
        await loadTasks();
      }
    },
    [columnDateMap, loadTasks],
  );

  const handleToggleTaskStatus = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      const isDone = task.status === "done";
      const newStatus = isDone ? ("todo" as const) : ("done" as const);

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
      } catch {
        toast.error("ステータスの変更に失敗しました");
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
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setDetailTask(null);
      try {
        await deleteTask(taskId);
        toast.success("タスクを削除しました");
      } catch {
        toast.error("タスクの削除に失敗しました");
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
    } catch {
      toast.error(editingTask ? "タスクの更新に失敗しました" : "タスクの作成に失敗しました");
    }
  };

  const todayColumn = columns.find((c) => c.isToday);
  const estimatedTotal = useMemo(
    () => (todayColumn?.tasks ?? []).reduce((sum, t) => sum + (t.estimatedPomodoros ?? 0), 0),
    [todayColumn],
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <div className="bg-muted h-7 w-40 animate-pulse rounded" />
            <div className="bg-muted h-4 w-56 animate-pulse rounded" />
          </div>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="bg-muted h-64 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-3 sm:gap-6 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">ダッシュボード</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            タスクをドラッグして日付に割り当てましょう
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <StreakBadge />
          <WeeklyGoalProgress weekStart={weekStart} weekEnd={weekEnd} />
          <TodayPomodoroProgress todayStr={todayStr} estimatedTotal={estimatedTotal} />
        </div>
      </div>

      <WeeklyKanbanBoard
        columns={columns}
        onMoveTask={handleMoveTask}
        onTaskClick={handleTaskClick}
        onAddTask={handleAddTask}
        onToggleTaskStatus={handleToggleTaskStatus}
      />

      <TaskDetailPopover
        task={detailTask}
        open={detailTask !== null}
        onClose={() => setDetailTask(null)}
        onEdit={handleEditFromDetail}
        onToggleStatus={handleToggleTaskStatus}
        onDelete={handleDeleteTask}
      />

      <DashboardTaskFormModal
        key={modalKey}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
          setDefaultScheduledDate(undefined);
        }}
        onSubmit={handleSubmit}
        goals={goals}
        task={editingTask}
        defaultScheduledDate={defaultScheduledDate}
      />
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { DashboardTaskFormModal } from "@features/dashboard/components/DashboardTaskFormModal";
import { TodayPomodoroProgress } from "@features/dashboard/components/TodayPomodoroProgress";
import { fetchDashboardTasks } from "@features/dashboard/fetchers/fetchDashboardTasks";
import { buildMovePayload, moveTask } from "@features/dashboard/fetchers/moveTask";
import { getWeekDateStrings, toLocalDateString } from "@features/dashboard/hooks/useKanbanColumns";
import { createTask } from "@features/goals/fetchers/createTask";
import { fetchGoals } from "@features/goals/fetchers/fetchGoals";
import { updateTask } from "@features/goals/fetchers/updateTask";
import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { WeeklyKanbanBoard } from "./WeeklyKanbanBoard";
import { useWeeklyKanban } from "../hooks/useWeeklyKanban";

import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types";
import type { Goal } from "@features/goals/types";
import type { CreateTaskInput } from "@schemas/task";

export function WeeklyPlanningContent() {
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState(0);

  const columns = useWeeklyKanban(tasks);
  const weekDates = useMemo(() => getWeekDateStrings(new Date()), []);
  const todayStr = useMemo(() => toLocalDateString(new Date()), []);
  const { onSessionComplete } = usePomodoro();

  const loadTasks = useCallback(async () => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    const todayLocal = toLocalDateString(today);

    const weekStart = dateStrings["mon"]!;
    const weekEnd = dateStrings["sun"]!;

    const data = await fetchDashboardTasks(weekStart, weekEnd, todayLocal);
    setTasks(data);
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

  // Refresh tasks when a pomodoro session completes
  useEffect(() => {
    return onSessionComplete(() => {
      loadTasks();
    });
  }, [onSessionComplete, loadTasks]);

  const handleMoveTask = useCallback(
    async (taskId: string, toColumn: KanbanColumnId) => {
      const payload = buildMovePayload(toColumn, weekDates, "");
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            ...(payload.status && { status: payload.status }),
            ...(payload.scheduledDate !== undefined && { scheduledDate: payload.scheduledDate }),
            ...(payload.addedToTodayAt !== undefined && { addedToTodayAt: payload.addedToTodayAt }),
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
    [weekDates, loadTasks],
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

  const handleEditTask = (task: DashboardTask) => {
    setEditingTask(task);
    setDefaultScheduledDate(undefined);
    setModalKey((k) => k + 1);
    setModalOpen(true);
  };

  const handleAddTask = useCallback(
    (columnId: KanbanColumnId) => {
      setEditingTask(null);

      if (columnId === "unassigned") {
        setDefaultScheduledDate(undefined);
      } else {
        setDefaultScheduledDate(weekDates[columnId]);
      }

      setModalKey((k) => k + 1);
      setModalOpen(true);
    },
    [weekDates],
  );

  const handleSubmit = async (data: CreateTaskInput, keepOpen?: boolean) => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, data as unknown as Record<string, unknown>);
        toast.success("タスクを更新しました");
      } else {
        await createTask(data);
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

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const scheduledTasks = tasks.filter((t) => t.scheduledDate).length;

  // Today's estimated pomodoros for progress display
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
        <div className="grid grid-cols-8 gap-3">
          {Array.from({ length: 8 }, (_, i) => (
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
            タスクをドラッグして曜日に割り当てましょう
          </p>
        </div>
        <div className="flex items-center gap-3">
          <TodayPomodoroProgress todayStr={todayStr} estimatedTotal={estimatedTotal} />
          <div className="border-border/60 hidden items-center gap-4 rounded-xl border bg-white px-4 py-2 shadow-sm sm:flex">
            <span className="text-muted-foreground text-sm">全{totalTasks}件</span>
            <span className="text-sm font-bold text-emerald-600">{completedTasks}件完了</span>
            <span className="text-sm font-bold text-orange-600">
              {scheduledTasks}件スケジュール済
            </span>
          </div>
        </div>
      </div>

      <WeeklyKanbanBoard
        columns={columns}
        onMoveTask={handleMoveTask}
        onEditTask={handleEditTask}
        onAddTask={handleAddTask}
        onToggleTaskStatus={handleToggleTaskStatus}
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

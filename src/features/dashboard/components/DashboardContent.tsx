"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { createTask } from "@features/goals/fetchers/createTask";
import { fetchGoals } from "@features/goals/fetchers/fetchGoals";
import { updateTask } from "@features/goals/fetchers/updateTask";
import { PomodoroTimer } from "@features/timer/components/PomodoroTimer";

import { useAuth } from "@hooks/useAuth";

import { getUserDisplayName } from "@lib/auth";

import { CalendarView } from "./CalendarView";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { DashboardTaskFormModal } from "./DashboardTaskFormModal";
import { KanbanBoard } from "./KanbanBoard";
import { TodayProgressSummary } from "./TodayProgressSummary";
import { ViewToggle } from "./ViewToggle";
import { fetchDashboardTasks } from "../fetchers/fetchDashboardTasks";
import { buildMovePayload, moveTask } from "../fetchers/moveTask";
import { useCalendarDragDrop } from "../hooks/useCalendarDragDrop";
import {
  getNextMondayString,
  getWeekDateStrings,
  toLocalDateString,
  useKanbanColumns,
} from "../hooks/useKanbanColumns";

import type { DashboardTask, DashboardViewMode, KanbanColumnId } from "../types";
import type { Goal } from "@features/goals/types";
import type { CreateTaskInput } from "@schemas/task";

const VIEW_STORAGE_KEY = "pomovue:dashboard-view";

export const DashboardContent = () => {
  const { user } = useAuth();

  const [viewMode, setViewMode] = useState<DashboardViewMode>(() => {
    if (typeof window === "undefined") return "board";
    return (localStorage.getItem(VIEW_STORAGE_KEY) as DashboardViewMode) ?? "board";
  });
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState(0);

  const handleViewModeChange = useCallback((mode: DashboardViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_STORAGE_KEY, mode);
  }, []);

  const columns = useKanbanColumns(tasks);
  const weekDates = getWeekDateStrings(new Date());
  const nextMonday = getNextMondayString(new Date());

  const todayStats = useMemo(() => {
    const todayStr = toLocalDateString(new Date());
    const todayTasks = tasks.filter((t) => {
      const isAddedToday = t.addedToTodayAt?.slice(0, 10) === todayStr;
      const isScheduledToday = t.scheduledDate?.slice(0, 10) === todayStr;
      return isAddedToday || isScheduledToday;
    });
    return {
      completed: todayTasks.filter((t) => t.status === "done").length,
      total: todayTasks.length,
      pomodoros: todayTasks.reduce((sum, t) => sum + t.pomodoroCount, 0),
    };
  }, [tasks]);

  const loadTasks = useCallback(async () => {
    const today = new Date();
    const dateStrings = getWeekDateStrings(today);
    const todayStr = toLocalDateString(today);

    const weekStart = dateStrings["mon"]!;
    // 来週分も含めるため、来週日曜までを範囲に
    const nm = getNextMondayString(today);
    const nextSunday = new Date(nm);
    nextSunday.setDate(nextSunday.getDate() + 6);
    const weekEnd = toLocalDateString(nextSunday);

    const data = await fetchDashboardTasks(weekStart, weekEnd, todayStr);
    setTasks(data);
  }, []);

  const { handleCalendarDropWithTask, handleUnschedule } = useCalendarDragDrop(setTasks, loadTasks);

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

  const handleMoveTask = useCallback(
    async (taskId: string, toColumn: KanbanColumnId) => {
      const payload = buildMovePayload(toColumn, weekDates, nextMonday);
      // 楽観的更新
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            ...(payload.status && { status: payload.status }),
            ...(payload.scheduledDate !== undefined && { scheduledDate: payload.scheduledDate }),
            ...(payload.addedToTodayAt !== undefined && { addedToTodayAt: payload.addedToTodayAt }),
            ...(payload.status === "done" && { completedAt: new Date().toISOString() }),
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
    [weekDates, nextMonday, loadTasks],
  );

  const handleToggleTaskStatus = useCallback(
    async (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      const isDone = task.status === "done";
      const newStatus = isDone ? ("todo" as const) : ("done" as const);

      // 楽観的更新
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

      if (columnId === "today" || columnId === "done") {
        // 今日・完了カラム → 今日の日付をプリセット
        const todayStr = toLocalDateString(new Date());
        setDefaultScheduledDate(todayStr);
      } else if (columnId === "next_week") {
        setDefaultScheduledDate(nextMonday);
      } else {
        // 曜日カラム → その日の日付をプリセット
        setDefaultScheduledDate(weekDates[columnId]);
      }

      setModalKey((k) => k + 1);
      setModalOpen(true);
    },
    [weekDates, nextMonday],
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

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ダッシュボード</h1>
          <p className="text-muted-foreground mt-1">ようこそ、{getUserDisplayName(user)} さん</p>
        </div>
        <div className="flex items-center gap-3">
          <TodayProgressSummary
            completed={todayStats.completed}
            total={todayStats.total}
            pomodoros={todayStats.pomodoros}
          />
          <PomodoroTimer />
          <ViewToggle viewMode={viewMode} onChange={handleViewModeChange} />
        </div>
      </div>

      {viewMode === "board" ? (
        <KanbanBoard
          columns={columns}
          onMoveTask={handleMoveTask}
          onEditTask={handleEditTask}
          onAddTask={handleAddTask}
          onToggleTaskStatus={handleToggleTaskStatus}
        />
      ) : (
        <CalendarView
          tasks={tasks}
          weekDates={weekDates}
          onEditTask={handleEditTask}
          onScheduleTask={(taskId, date, hour, minutes) => {
            const task = tasks.find((t) => t.id === taskId);
            if (task) handleCalendarDropWithTask(taskId, { date, hour, minutes }, task);
          }}
          onUnscheduleTask={handleUnschedule}
        />
      )}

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
};

"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { createTask } from "@features/goals/fetchers/createTask";
import { deleteTask } from "@features/goals/fetchers/deleteTask";
import { fetchGoals } from "@features/goals/fetchers/fetchGoals";
import { updateTask } from "@features/goals/fetchers/updateTask";
import { usePomodoro } from "@features/timer/hooks/usePomodoro";

import { DailyCalendarGrid } from "./DailyCalendarGrid";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { DashboardTaskFormModal } from "./DashboardTaskFormModal";
import { TaskDetailPopover } from "./TaskDetailPopover";
import { TodayPomodoroProgress } from "./TodayPomodoroProgress";
import {
  DAY_LABELS_EN,
  DAY_LABELS_JA,
  DASHBOARD,
  DEFAULT_GOAL_COLOR,
  DRAG_SENSOR,
  DROP_ID,
  TASK_STATUS,
  extractDateStr,
  isWeekend,
} from "../constants";
import { fetchDashboardTasks } from "../fetchers/fetchDashboardTasks";
import { moveTask } from "../fetchers/moveTask";
import { useCalendarDragDrop } from "../hooks/useCalendarDragDrop";
import { toLocalDateString } from "../hooks/useKanbanColumns";

import type { DashboardTask } from "../types";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import type { Goal } from "@features/goals/types";
import type { CreateTaskInput } from "@schemas/task";

function getFutureDayColumns(_todayStr: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: DASHBOARD.FUTURE_DAYS }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i + 1); // start from tomorrow
    const dateStr = toLocalDateString(d);
    const dayOfWeek = d.getDay();
    return {
      dateStr,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      dayLabel: DAY_LABELS_EN[dayOfWeek] ?? "",
      isWeekend: isWeekend(dayOfWeek),
    };
  });
}

export const DashboardContent = () => {
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [modalKey, setModalKey] = useState(0);
  const [activeTask, setActiveTask] = useState<DashboardTask | null>(null);
  const [popoverTask, setPopoverTask] = useState<DashboardTask | null>(null);

  const todayStr = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return toLocalDateString(today);
  }, []);

  const futureDays = useMemo(() => getFutureDayColumns(todayStr), [todayStr]);

  const dateRange = useMemo(() => {
    const last = futureDays[futureDays.length - 1]!.dateStr;
    return { start: todayStr, end: last };
  }, [todayStr, futureDays]);

  const loadTasks = useCallback(async () => {
    const data = await fetchDashboardTasks(dateRange.start, dateRange.end, todayStr);
    setTasks(data);
  }, [dateRange, todayStr]);

  const { handleDayDrop } = useCalendarDragDrop(setTasks, loadTasks);
  const { onSessionComplete } = usePomodoro();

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

  // Today's tasks: scheduled for today OR addedToTodayAt is today
  const allTodayTasks = useMemo(() => {
    return tasks.filter((t) => {
      const isScheduledToday = extractDateStr(t.scheduledDate) === todayStr;
      const isAddedToday = extractDateStr(t.addedToTodayAt) === todayStr;
      return isScheduledToday || isAddedToday;
    });
  }, [tasks, todayStr]);

  const todayTodoTasks = useMemo(
    () => allTodayTasks.filter((t) => t.status !== TASK_STATUS.DONE),
    [allTodayTasks],
  );
  const todayDoneTasks = useMemo(
    () => allTodayTasks.filter((t) => t.status === TASK_STATUS.DONE),
    [allTodayTasks],
  );

  // IDs of today's tasks (to avoid duplicates in future day columns)
  const todayTaskIds = useMemo(() => new Set(allTodayTasks.map((t) => t.id)), [allTodayTasks]);

  // Future day tasks: grouped by date, excluding today's tasks
  const futureTasksByDate = useMemo(() => {
    const dateSet = new Set(futureDays.map((d) => d.dateStr));
    const map = new Map<string, DashboardTask[]>();
    for (const t of tasks) {
      const date = extractDateStr(t.scheduledDate);
      if (!date || !dateSet.has(date)) continue;
      if (todayTaskIds.has(t.id)) continue;
      const list = map.get(date) ?? [];
      list.push(t);
      map.set(date, list);
    }
    return map;
  }, [tasks, futureDays, todayTaskIds]);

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
      } catch {
        toast.error("ステータスの変更に失敗しました");
        await loadTasks();
      }
    },
    [tasks, loadTasks],
  );

  const handleTaskClick = (task: DashboardTask) => {
    setPopoverTask(task);
  };

  const handleOpenEditModal = () => {
    if (popoverTask) {
      setEditingTask(popoverTask);
      setDefaultScheduledDate(undefined);
      setModalKey((k) => k + 1);
      setModalOpen(true);
    }
    setPopoverTask(null);
  };

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setPopoverTask(null);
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

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: DRAG_SENSOR.POINTER_DISTANCE },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: DRAG_SENSOR.TOUCH_DELAY,
        tolerance: DRAG_SENSOR.TOUCH_TOLERANCE,
      },
    }),
  );

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Drop on Today column → set scheduledDate to today
    if (overId === DROP_ID.TODAY) {
      handleDayDrop(taskId, todayStr);
      return;
    }

    // Drop on Done column → mark as done
    if (overId === DROP_ID.DONE) {
      handleToggleTaskStatus(taskId);
      return;
    }

    // Drop on day column: id format = "day:{dateStr}"
    if (overId.startsWith(DROP_ID.dayPrefix)) {
      const dateStr = overId.slice(DROP_ID.dayPrefix.length);
      handleDayDrop(taskId, dateStr);
    }
  }

  const handleAddTask = useCallback(() => {
    setEditingTask(null);
    setDefaultScheduledDate(todayStr);
    setModalKey((k) => k + 1);
    setModalOpen(true);
  }, [todayStr]);

  const estimatedTotal = useMemo(
    () => allTodayTasks.reduce((sum, t) => sum + (t.estimatedPomodoros ?? 0), 0),
    [allTodayTasks],
  );

  const todayDate = new Date();
  const todayFormatted = `${todayDate.getFullYear()}年${todayDate.getMonth() + 1}月${todayDate.getDate()}日（${DAY_LABELS_JA[todayDate.getDay()] ?? ""}）`;

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="flex h-dvh flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-3 py-2 sm:px-6 sm:py-4">
        <h1 className="text-base font-bold sm:text-xl">{todayFormatted}</h1>
        <TodayPomodoroProgress todayStr={todayStr} estimatedTotal={estimatedTotal} />
      </div>

      {/* Main content */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <DailyCalendarGrid
            todayTasks={todayTodoTasks}
            doneTasks={todayDoneTasks}
            futureDays={futureDays}
            futureTasksByDate={futureTasksByDate}
            onEditTask={handleTaskClick}
            onToggleStatus={handleToggleTaskStatus}
            onAddTask={handleAddTask}
            selectedTaskId={popoverTask?.id}
          />
        </div>
        <DragOverlay>
          {activeTask && (
            <div
              className="bg-card w-48 rotate-2 rounded-md border px-2 py-1.5 shadow-lg"
              style={{
                borderLeftWidth: "3px",
                borderLeftColor: activeTask.goal?.color ?? DEFAULT_GOAL_COLOR,
              }}
            >
              <p className="text-foreground truncate text-xs font-medium">{activeTask.title}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <TaskDetailPopover
        task={popoverTask}
        open={popoverTask !== null}
        onClose={() => setPopoverTask(null)}
        onEdit={handleOpenEditModal}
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
};

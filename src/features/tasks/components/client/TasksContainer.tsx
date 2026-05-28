"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { fetchGoals } from "@features/goals/list/hooks/query/useGetGoals";
import { usePomodoro } from "@features/pomodoro-timer/hooks/usePomodoro";
import { CALENDAR_VIEW_MODE } from "@features/tasks/constants/time-grid";
import { useTaskMutations } from "@features/tasks/hooks/mutation/useTaskMutations";
import { fetchKanbanTasks } from "@features/tasks/hooks/query/useGetKanbanTasks";
import { useCalendarDnd } from "@features/tasks/hooks/useCalendarDnd";
import { useCalendarNavigation } from "@features/tasks/hooks/useCalendarNavigation";
import { buildRangeLabel, getWeekRange } from "@features/tasks/lib/time-grid";

import { throwApiError } from "@lib/api-client";

import { TasksPresenter } from "./TasksPresenter";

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
  const [goalTree, setGoalTree] = useState<GoalTreeItem[]>([]);
  const [goalsForForm, setGoalsForForm] = useState<Goal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [detailTask, setDetailTask] = useState<KanbanTask | null>(null);
  const [editingTask, setEditingTask] = useState<KanbanTask | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalKey, setModalKey] = useState<number>(0);
  const [defaultScheduledDate, setDefaultScheduledDate] = useState<string | undefined>();
  const [pendingSlotStart, setPendingSlotStart] = useState<{
    dateStr: string;
    startHourMinute: string;
  } | null>(null);

  const calendar = useCalendarNavigation();
  const { onSessionComplete } = usePomodoro();

  const loadTasks = useCallback(async (): Promise<void> => {
    const { weekStart, weekEnd } = getWeekRange(new Date());
    const fetchedTasks = await fetchKanbanTasks(weekStart, weekEnd, calendar.todayStr);
    setTasks(fetchedTasks);
  }, [calendar.todayStr]);

  const loadGoalsTree = useCallback(async (): Promise<void> => {
    setGoalTree(await fetchGoalTree());
  }, []);

  const loadGoalsForForm = useCallback(async (): Promise<void> => {
    setGoalsForForm(await fetchGoals("active"));
  }, []);

  useEffect(() => {
    const init = async (): Promise<void> => {
      try {
        await Promise.all([loadTasks(), loadGoalsTree(), loadGoalsForForm()]);
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [loadTasks, loadGoalsTree, loadGoalsForForm]);

  useEffect(() => {
    return onSessionComplete(() => {
      void loadTasks();
    });
  }, [onSessionComplete, loadTasks]);

  const mutations = useTaskMutations({
    tasks,
    setTasks,
    detailTask,
    setDetailTask,
    goals: goalsForForm,
    loadTasks,
  });

  const dnd = useCalendarDnd({
    onMoveTask: mutations.move,
    onResizeTask: mutations.resize,
    onScheduleFromSidebar: mutations.scheduleFromSidebar,
    onUnscheduleTask: mutations.unschedule,
  });

  const tasksByDate = useMemo<Record<string, KanbanTask[]>>(() => {
    const map: Record<string, KanbanTask[]> = {};
    for (const dateStr of calendar.visibleDateStrings) map[dateStr] = [];

    for (const task of tasks) {
      if (task.scheduledStartTime === null) continue;
      const taskDate = task.scheduledDate?.slice(0, 10);
      if (taskDate && map[taskDate] !== undefined) {
        map[taskDate].push(task);
      }
    }

    return map;
  }, [tasks, calendar.visibleDateStrings]);

  // Inbox: ゴール無し かつ 未配置 のタスク
  const inboxTasks = useMemo<KanbanTask[]>(() => {
    return tasks.filter(
      (task) => task.status !== "done" && task.goalId === null && task.scheduledStartTime === null,
    );
  }, [tasks]);

  // ゴールごとの未配置タスクを tasks state から派生して構築。
  // goalTree は goal 自体のメタ情報（名前 / 色 / 期間）のソースとして使う。
  // 楽観的更新で `tasks` が変わると即座に反映されるので、サイドバーへの戻りも追従する。
  const filteredGoalTree = useMemo<GoalTreeItem[]>(() => {
    return goalTree.map((goal) => ({
      ...goal,
      tasks: tasks
        .filter((t) => t.goalId === goal.id && t.status !== "done" && t.scheduledStartTime === null)
        .map((t) => ({
          id: t.id,
          title: t.title,
          priority: t.priority === "high" ? "high" : null,
          scheduledDate: t.scheduledDate,
        })),
    }));
  }, [goalTree, tasks]);

  // ----- Presenter 用に派生値を構築 -----
  const rangeLabel = useMemo(
    () => buildRangeLabel(calendar.viewMode, calendar.visibleDateStrings),
    [calendar.viewMode, calendar.visibleDateStrings],
  );

  const isTodayView = calendar.viewMode === CALENDAR_VIEW_MODE.TODAY;

  const days = useMemo(
    () =>
      calendar.visibleDateStrings.map((dateStr) => ({
        dateStr,
        tasks: tasksByDate[dateStr] ?? [],
        isToday: dateStr === calendar.todayStr,
      })),
    [calendar.visibleDateStrings, tasksByDate, calendar.todayStr],
  );

  const scheduledTasksForToday = tasksByDate[calendar.anchorDate] ?? [];

  const handleTaskClick = useCallback((task: KanbanTask): void => {
    setDetailTask(task);
  }, []);

  const handleCloseDetail = useCallback((): void => {
    setDetailTask(null);
  }, []);

  const handleSubmitTask = useCallback(
    async (
      formData: Parameters<typeof mutations.createOrUpdate>[1],
      keepOpen?: boolean,
    ): Promise<void> => {
      const result = await mutations.createOrUpdate(editingTask, formData);
      if (result.ok && !keepOpen) {
        setModalOpen(false);
        setEditingTask(null);
        setPendingSlotStart(null);
      }
    },
    [editingTask, mutations],
  );

  const handleCloseModal = useCallback((): void => {
    setModalOpen(false);
    setEditingTask(null);
    setPendingSlotStart(null);
  }, []);

  const handleClickSlot = useCallback((dateStr: string, startHourMinute: string): void => {
    setEditingTask(null);
    setDefaultScheduledDate(dateStr);
    setPendingSlotStart({ dateStr, startHourMinute });
    setModalKey((k) => k + 1);
    setModalOpen(true);
  }, []);

  return (
    <TasksPresenter
      loading={loading}
      viewMode={calendar.viewMode}
      onChangeViewMode={calendar.setViewMode}
      todayStr={calendar.todayStr}
      rangeLabel={rangeLabel}
      isTodayView={isTodayView}
      days={days}
      scheduledTasksForToday={scheduledTasksForToday}
      anchorDate={calendar.anchorDate}
      inboxTasks={inboxTasks}
      goals={filteredGoalTree}
      onPrev={calendar.prev}
      onNext={calendar.next}
      onJumpToToday={calendar.jumpToToday}
      onTaskClick={handleTaskClick}
      onClickSlot={handleClickSlot}
      dndSensors={dnd.sensors}
      onDragEnd={dnd.handleDragEnd}
      defaultScheduledDate={defaultScheduledDate}
      defaultStartHourMinute={pendingSlotStart?.startHourMinute}
      detailTask={detailTask}
      onCloseDetail={handleCloseDetail}
      onUpdateTaskField={mutations.updateField}
      onToggleTaskStatus={mutations.toggleStatus}
      onDeleteTask={mutations.remove}
      goalsForForm={goalsForForm}
      modalOpen={modalOpen}
      modalKey={modalKey}
      editingTask={editingTask}
      onSubmitTask={handleSubmitTask}
      onCloseModal={handleCloseModal}
    />
  );
};

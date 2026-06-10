import { useEffect, useMemo, useRef, useState } from "react";
import { PiWarningCircleBold } from "react-icons/pi";
import { toast } from "sonner";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { getActivePomodoroTaskId } from "@shared/pomodoro";

import { CALENDAR_VIEW_MODE } from "../shared/constants/time-grid";
import { buildGoalsById, mapTaskToCalendarTask } from "../shared/lib/map-task";
import {
  buildMovedSchedule,
  buildResizedEndTime,
  buildScheduleFromInbox,
} from "../shared/lib/schedule-drag";
import {
  addDaysToDateString,
  buildRangeLabel,
  getInitialScrollTopPx,
  getNavStepDays,
  getVisibleDates,
} from "../shared/lib/time-grid";

import { useCreateTask } from "./hooks/useCreateTask";
import { useDeleteTask } from "./hooks/useDeleteTask";
import { useGetGoals } from "./hooks/useGetGoals";
import { useGetStreak } from "./hooks/useGetStreak";
import { useGetTasks } from "./hooks/useGetTasks";
import { useGetWeeklyGoal } from "./hooks/useGetWeeklyGoal";
import { useTaskEditor } from "./hooks/useTaskEditor";
import { useTasksDnd } from "./hooks/useTasksDnd";
import { useUpdateTask } from "./hooks/useUpdateTask";
import { TasksTemplate } from "./template";

import type { components } from "@external/api-client/generated/types";
import type { CalendarViewMode } from "../shared/constants/time-grid";
import type { CalendarTask, TaskGoal } from "../shared/types";

type TaskUpdate = components["schemas"]["TaskUpdate"];
type WeeklyGoal = components["schemas"]["InsightsWeeklyGoal"];

const toDateString = (date: Date): string => {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const d = date.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const TasksPage = () => {
  const todayStr = useMemo<string>(() => toDateString(new Date()), []);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(CALENDAR_VIEW_MODE.TODAY);
  const [anchorDate, setAnchorDate] = useState<string>(todayStr);
  const [isBannerOpen, setIsBannerOpen] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const visibleDates = useMemo<string[]>(
    () => getVisibleDates(viewMode, anchorDate),
    [viewMode, anchorDate],
  );
  // 取得範囲は表示中の日付レンジ。ナビゲーションで変わると再取得（前データは keepPreviousData で保持）。
  const range = useMemo<{ from: string; to: string }>(
    () => ({
      from: visibleDates[0] ?? todayStr,
      to: visibleDates[visibleDates.length - 1] ?? todayStr,
    }),
    [visibleDates, todayStr],
  );

  const tasksQuery = useGetTasks(range);
  const goalsQuery = useGetGoals();
  const weeklyGoalQuery = useGetWeeklyGoal();
  const streakQuery = useGetStreak();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const isTodayView = viewMode === CALENDAR_VIEW_MODE.TODAY;
  const rangeLabel = useMemo<string>(
    () => buildRangeLabel(viewMode, visibleDates),
    [viewMode, visibleDates],
  );

  const goalsById = useMemo(() => buildGoalsById(goalsQuery.data ?? []), [goalsQuery.data]);
  const goals = useMemo<TaskGoal[]>(() => Object.values(goalsById), [goalsById]);

  // API の Task をカレンダー表示用へ変換（ゴール結合 / pomo は 0 固定）。
  const tasks = useMemo<CalendarTask[]>(
    () => (tasksQuery.data ?? []).map((task) => mapTaskToCalendarTask(task, goalsById)),
    [tasksQuery.data, goalsById],
  );
  // 全件取得 → 3 レーンに振り分ける（§4 インボックス再定義）。
  // ③ カレンダー: 時刻確定済み（DaysGrid が日付でさらに絞る）。
  const scheduledTasks = useMemo<CalendarTask[]>(
    () => tasks.filter((task) => task.scheduledStartTime !== null),
    [tasks],
  );
  // ① インボックス: 予定日なし（真の未計画 / バックログ）。
  const inboxTasks = useMemo<CalendarTask[]>(
    () => tasks.filter((task) => task.scheduledDate === null),
    [tasks],
  );
  // ② 今日やることリスト: 予定日が今日かつ時刻未確定。
  const todayListTasks = useMemo<CalendarTask[]>(
    () =>
      tasks.filter((task) => task.scheduledDate === todayStr && task.scheduledStartTime === null),
    [tasks, todayStr],
  );

  const weeklyGoal = useMemo<WeeklyGoal>(
    () => weeklyGoalQuery.data ?? { weeklyPomodoroGoal: null, completedPomodoros: 0, byGoal: [] },
    [weeklyGoalQuery.data],
  );

  const currentStreak = streakQuery.data?.currentStreak ?? 0;

  const isLoaded = !tasksQuery.isPending && !goalsQuery.isPending;
  useEffect(() => {
    if (!isLoaded) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = getInitialScrollTopPx(new Date());
  }, [isLoaded]);

  const handleCreate = (input: components["schemas"]["TaskCreate"]): void => {
    createTask.mutate(input, {
      onSuccess: () => toast.success("タスクを作成しました"),
      onError: () => toast.error("タスクの作成に失敗しました"),
    });
  };

  const handleUpdate = (id: string, input: TaskUpdate): void => {
    updateTask.mutate({ id, input }, { onError: () => toast.error("タスクの更新に失敗しました") });
  };

  const handleDelete = (id: string): void => {
    if (getActivePomodoroTaskId() === id) {
      toast.error("ポモドーロ実行中のタスクは削除できません");
      return;
    }
    deleteTask.mutate(id, {
      onSuccess: () => toast.success("タスクを削除しました"),
      onError: () => toast.error("タスクの削除に失敗しました"),
    });
  };

  const handleMoveTask = (taskId: string, dateStr: string, startHourMinute: string): void => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    handleUpdate(taskId, buildMovedSchedule(task, dateStr, startHourMinute));
  };

  const handleResizeTask = (taskId: string, endHourMinute: string): void => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    handleUpdate(taskId, { scheduledEndTime: buildResizedEndTime(task, endHourMinute) });
  };

  const handleScheduleFromInbox = (
    taskId: string,
    dateStr: string,
    startHourMinute: string,
    estimatedPomodoros: number | null,
  ): void => {
    const input: TaskUpdate = buildScheduleFromInbox(dateStr, startHourMinute, estimatedPomodoros);
    if (estimatedPomodoros === null) input.estimatedPomodoros = 1;
    handleUpdate(taskId, input);
  };

  const { sensors, handleDragEnd } = useTasksDnd({
    onMoveTask: handleMoveTask,
    onResizeTask: handleResizeTask,
    onScheduleFromInbox: handleScheduleFromInbox,
  });

  const editor = useTaskEditor({
    tasks,
    onCreate: handleCreate,
    onUpdate: handleUpdate,
    onDelete: handleDelete,
  });

  const handleChangeViewMode = (mode: CalendarViewMode): void => setViewMode(mode);
  const handlePrev = (): void =>
    setAnchorDate((prev) => addDaysToDateString(prev, -getNavStepDays(viewMode)));
  const handleNext = (): void =>
    setAnchorDate((prev) => addDaysToDateString(prev, getNavStepDays(viewMode)));
  const handleJumpToToday = (): void => setAnchorDate(todayStr);
  const handleToggleBanner = (): void => setIsBannerOpen((prev) => !prev);

  if (tasksQuery.isPending || goalsQuery.isPending) return <PageLoading />;
  if (tasksQuery.isError) {
    return (
      <EmptyState
        icon={<PiWarningCircleBold className="text-destructive size-6" />}
        title="タスクを読み込めませんでした"
        description="時間をおいて再度お試しください。"
        action={{ label: "再読み込み", onClick: () => tasksQuery.refetch() }}
      />
    );
  }

  return (
    <TasksTemplate
      goals={goals}
      editor={editor}
      calendar={{
        scrollRef,
        viewMode,
        isTodayView,
        visibleDates,
        todayStr,
        rangeLabel,
        currentStreak,
        scheduledTasks,
        todayListTasks,
        sensors,
        onDragEnd: handleDragEnd,
        onChangeViewMode: handleChangeViewMode,
        onPrev: handlePrev,
        onNext: handleNext,
        onJumpToToday: handleJumpToToday,
        onTaskClick: editor.openDetail,
        onClickSlot: editor.openCreate,
        inboxTasks,
        onInboxTaskClick: editor.openDetail,
        onAddInboxTask: editor.openCreateBlank,
        weeklyGoal,
        isBannerOpen,
        onToggleBanner: handleToggleBanner,
      }}
    />
  );
};

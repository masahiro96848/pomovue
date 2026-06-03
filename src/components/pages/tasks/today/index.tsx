import { useEffect, useMemo, useRef, useState } from "react";

import { CALENDAR_VIEW_MODE } from "../shared/constants/time-grid";
import { getMovedSchedule, getResizedEndTime } from "../shared/lib/schedule-drag";
import {
  addDaysToDateString,
  buildRangeLabel,
  getInitialScrollTopPx,
  getNavStepDays,
  getVisibleDates,
} from "../shared/lib/time-grid";

import { useTaskEditor } from "./hooks/useTaskEditor";
import { useTasksDnd } from "./hooks/useTasksDnd";
import {
  buildMockInboxTasks,
  buildMockScheduledTasks,
  buildMockWeeklyGoals,
  MOCK_GOALS,
} from "./mock";
import { TasksTemplate } from "./template";

import type { CalendarViewMode } from "../shared/constants/time-grid";
import type { CalendarTask } from "../shared/types";

const toDateString = (date: Date): string => {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const d = date.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// 表示範囲ぶんの予定済みタスク + インボックス（未スケジュール）をまとめて 1 つの state に持つ。
const buildTasks = (viewMode: CalendarViewMode, anchorDate: string): CalendarTask[] => [
  ...getVisibleDates(viewMode, anchorDate).flatMap(buildMockScheduledTasks),
  ...buildMockInboxTasks(),
];

export const TasksPage = () => {
  const todayStr = useMemo<string>(() => toDateString(new Date()), []);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(CALENDAR_VIEW_MODE.TODAY);
  const [anchorDate, setAnchorDate] = useState<string>(todayStr);
  const [isBannerOpen, setIsBannerOpen] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isTodayView = viewMode === CALENDAR_VIEW_MODE.TODAY;
  const visibleDates = useMemo<string[]>(
    () => getVisibleDates(viewMode, anchorDate),
    [viewMode, anchorDate],
  );
  const rangeLabel = useMemo<string>(
    () => buildRangeLabel(viewMode, visibleDates),
    [viewMode, visibleDates],
  );

  // Phase 4 はモックをローカル state に持ち、D&D の結果を楽観的に反映する。
  // 表示モード / 日付を切り替えたらその範囲のモックへリセットする（API 接続は Phase 5）。
  const [tasks, setTasks] = useState<CalendarTask[]>(() => buildTasks(viewMode, anchorDate));
  useEffect(() => {
    setTasks(buildTasks(viewMode, anchorDate));
  }, [viewMode, anchorDate]);

  const scheduledTasks = useMemo<CalendarTask[]>(
    () => tasks.filter((task) => task.scheduledStartTime !== null),
    [tasks],
  );
  const inboxTasks = useMemo<CalendarTask[]>(
    () => tasks.filter((task) => task.scheduledStartTime === null),
    [tasks],
  );

  const weeklyGoals = useMemo(() => buildMockWeeklyGoals(), []);
  const weeklyAchievedCount = weeklyGoals.filter((goal) => goal.isAchieved).length;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = getInitialScrollTopPx(new Date());
  }, []);

  const handleMoveTask = (taskId: string, deltaY: number): void => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const { startTime, endTime } = getMovedSchedule(task, deltaY);
        return {
          ...task,
          scheduledStartTime: startTime,
          scheduledEndTime: endTime,
          scheduledDate: startTime?.slice(0, 10) ?? task.scheduledDate,
        };
      }),
    );
  };

  const handleResizeTask = (taskId: string, deltaY: number): void => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, scheduledEndTime: getResizedEndTime(task, deltaY) } : task,
      ),
    );
  };

  const { sensors, handleDragEnd } = useTasksDnd({
    onMoveTask: handleMoveTask,
    onResizeTask: handleResizeTask,
  });

  const editor = useTaskEditor({ goals: MOCK_GOALS, setTasks });

  const handleChangeViewMode = (mode: CalendarViewMode): void => setViewMode(mode);
  const handlePrev = (): void =>
    setAnchorDate((prev) => addDaysToDateString(prev, -getNavStepDays(viewMode)));
  const handleNext = (): void =>
    setAnchorDate((prev) => addDaysToDateString(prev, getNavStepDays(viewMode)));
  const handleJumpToToday = (): void => setAnchorDate(todayStr);
  const handleToggleBanner = (): void => setIsBannerOpen((prev) => !prev);

  return (
    <TasksTemplate
      goals={MOCK_GOALS}
      editor={editor}
      calendar={{
        scrollRef,
        viewMode,
        isTodayView,
        visibleDates,
        todayStr,
        rangeLabel,
        scheduledTasks,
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
        weeklyGoals,
        weeklyAchievedCount,
        isBannerOpen,
        onToggleBanner: handleToggleBanner,
      }}
    />
  );
};

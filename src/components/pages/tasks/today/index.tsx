import { useEffect, useMemo, useRef, useState } from "react";

import { CALENDAR_VIEW_MODE } from "../shared/constants/time-grid";
import { getMovedSchedule, getResizedEndTime } from "../shared/lib/schedule-drag";
import {
  addDaysToDateString,
  buildRangeLabel,
  getInitialScrollTopPx,
} from "../shared/lib/time-grid";

import { useTaskEditor } from "./hooks/useTaskEditor";
import { useTasksDnd } from "./hooks/useTasksDnd";
import { buildMockScheduledTasks, MOCK_GOALS } from "./mock";
import { TasksTemplate } from "./template";

import type { CalendarViewMode } from "../shared/constants/time-grid";
import type { CalendarTask } from "../shared/types";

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
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isTodayView = viewMode === CALENDAR_VIEW_MODE.TODAY;
  const rangeLabel = useMemo<string>(
    () => buildRangeLabel(viewMode, [anchorDate]),
    [viewMode, anchorDate],
  );

  // Phase 2 はモックをローカル state に持ち、D&D の結果を楽観的に反映する。
  // 日付を切り替えたらその日のモックへリセットする（API 接続は Phase 5）。
  const [scheduledTasks, setScheduledTasks] = useState<CalendarTask[]>(() =>
    buildMockScheduledTasks(anchorDate),
  );
  useEffect(() => {
    setScheduledTasks(buildMockScheduledTasks(anchorDate));
  }, [anchorDate]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = getInitialScrollTopPx(new Date());
  }, []);

  const handleMoveTask = (taskId: string, deltaY: number): void => {
    setScheduledTasks((prev) =>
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
    setScheduledTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, scheduledEndTime: getResizedEndTime(task, deltaY) } : task,
      ),
    );
  };

  const { sensors, handleDragEnd } = useTasksDnd({
    onMoveTask: handleMoveTask,
    onResizeTask: handleResizeTask,
  });

  const editor = useTaskEditor({ goals: MOCK_GOALS, setScheduledTasks });

  const handleChangeViewMode = (mode: CalendarViewMode): void => setViewMode(mode);
  const handlePrev = (): void => setAnchorDate((prev) => addDaysToDateString(prev, -1));
  const handleNext = (): void => setAnchorDate((prev) => addDaysToDateString(prev, 1));
  const handleJumpToToday = (): void => setAnchorDate(todayStr);

  return (
    <TasksTemplate
      goals={MOCK_GOALS}
      editor={editor}
      calendar={{
        scrollRef,
        viewMode,
        isTodayView,
        anchorDate,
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
      }}
    />
  );
};

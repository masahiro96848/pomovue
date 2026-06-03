import { useEffect, useMemo, useRef, useState } from "react";

import { CALENDAR_VIEW_MODE } from "../shared/constants/time-grid";
import {
  addDaysToDateString,
  buildRangeLabel,
  getInitialScrollTopPx,
} from "../shared/lib/time-grid";

import { buildMockScheduledTasks } from "./mock";
import { TasksPresenter } from "./presenter";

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
  const scheduledTasks = useMemo<CalendarTask[]>(
    () => buildMockScheduledTasks(anchorDate),
    [anchorDate],
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = getInitialScrollTopPx(new Date());
  }, []);

  const handleChangeViewMode = (mode: CalendarViewMode): void => setViewMode(mode);
  const handlePrev = (): void => setAnchorDate((prev) => addDaysToDateString(prev, -1));
  const handleNext = (): void => setAnchorDate((prev) => addDaysToDateString(prev, 1));
  const handleJumpToToday = (): void => setAnchorDate(todayStr);

  // Phase 3 でタスク詳細ドロワー / 作成モーダルを接続する。
  const handleTaskClick = (_task: CalendarTask): void => {};
  const handleClickSlot = (_dateStr: string, _startHourMinute: string): void => {};

  return (
    <TasksPresenter
      scrollRef={scrollRef}
      viewMode={viewMode}
      isTodayView={isTodayView}
      anchorDate={anchorDate}
      rangeLabel={rangeLabel}
      scheduledTasks={scheduledTasks}
      onChangeViewMode={handleChangeViewMode}
      onPrev={handlePrev}
      onNext={handleNext}
      onJumpToToday={handleJumpToToday}
      onTaskClick={handleTaskClick}
      onClickSlot={handleClickSlot}
    />
  );
};

"use client";

import { useCallback, useMemo, useState } from "react";

import {
  CALENDAR_VIEW_MODE,
  FEW_DAYS_COUNT,
  type CalendarViewMode,
} from "@features/tasks/constants/time-grid";
import { addDaysToDateString } from "@features/tasks/lib/time-grid";

import { toDateString } from "@shared/lib/date";

export type CalendarNavigation = {
  viewMode: CalendarViewMode;
  setViewMode: (mode: CalendarViewMode) => void;
  anchorDate: string;
  todayStr: string;
  visibleDateStrings: string[];
  prev: () => void;
  next: () => void;
  jumpToToday: () => void;
};

/** カレンダーのビュー切替・日付ナビゲーションを集約したフック */
export const useCalendarNavigation = (): CalendarNavigation => {
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(CALENDAR_VIEW_MODE.TODAY);
  const [anchorDate, setAnchorDate] = useState<string>(todayStr);

  const visibleDateStrings = useMemo<string[]>(() => {
    if (viewMode === CALENDAR_VIEW_MODE.TODAY) return [anchorDate];
    return Array.from({ length: FEW_DAYS_COUNT }, (_, i) => addDaysToDateString(anchorDate, i));
  }, [viewMode, anchorDate]);

  const prev = useCallback((): void => {
    const step = viewMode === CALENDAR_VIEW_MODE.TODAY ? 1 : FEW_DAYS_COUNT;
    setAnchorDate((d) => addDaysToDateString(d, -step));
  }, [viewMode]);

  const next = useCallback((): void => {
    const step = viewMode === CALENDAR_VIEW_MODE.TODAY ? 1 : FEW_DAYS_COUNT;
    setAnchorDate((d) => addDaysToDateString(d, step));
  }, [viewMode]);

  const jumpToToday = useCallback((): void => {
    setAnchorDate(todayStr);
  }, [todayStr]);

  return {
    viewMode,
    setViewMode,
    anchorDate,
    todayStr,
    visibleDateStrings,
    prev,
    next,
    jumpToToday,
  };
};

"use client";

import { useCallback, useMemo, useState } from "react";

import { getSundayUTC } from "@shared/lib/date";

// --- 定数 ---

const DISMISS_KEY_PREFIX = "pomovue:review-banner-dismissed:";

/** バナーを表示する曜日（0=日曜, 1=月曜） */
const BANNER_VISIBLE_DAYS = new Set([0, 1]);

// --- dismiss 状態の永続化 ---

const buildDismissKey = (weekStartDate: string): string => {
  return `${DISMISS_KEY_PREFIX}${weekStartDate}`;
};

const saveDismissState = (weekStartDate: string): void => {
  localStorage.setItem(buildDismissKey(weekStartDate), "true");
};

const loadDismissState = (weekStartDate: string): boolean => {
  if (typeof window === "undefined" || !weekStartDate) return false;
  return localStorage.getItem(buildDismissKey(weekStartDate)) === "true";
};

/** 前週の日曜日を "YYYY-MM-DD" で返す */
const getPrevWeekStartDate = (): string => {
  const now = new Date();
  const currentSunday = getSundayUTC(now);
  const prevSunday = new Date(currentSunday);
  prevSunday.setUTCDate(prevSunday.getUTCDate() - 7);
  return prevSunday.toISOString().slice(0, 10);
};

// --- Hook ---

type UseGetReviewReadinessReturn = {
  isVisible: boolean;
  dismiss: () => void;
};

export const useGetReviewReadiness = (): UseGetReviewReadinessReturn => {
  const prevWeekStart = useMemo(() => getPrevWeekStartDate(), []);
  const [isDismissed, setIsDismissed] = useState<boolean>(() => loadDismissState(prevWeekStart));

  const isVisible = useMemo((): boolean => {
    if (isDismissed) return false;
    const dayOfWeek = new Date().getDay();
    return BANNER_VISIBLE_DAYS.has(dayOfWeek);
  }, [isDismissed]);

  const dismiss = useCallback((): void => {
    saveDismissState(prevWeekStart);
    setIsDismissed(true);
  }, [prevWeekStart]);

  return { isVisible, dismiss };
};

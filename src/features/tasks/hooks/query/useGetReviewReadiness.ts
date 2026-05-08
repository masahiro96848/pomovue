"use client";

import { useCallback, useMemo, useState } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

// --- 型定義 ---

export type BannerState = "hidden" | "progress" | "ready";

export type ReviewReadinessData = {
  weekStartDate: string;
  pomodoroCount: number;
  activeDays: number;
  reviewId: string;
  isReviewCompleted: boolean;
  remainingPomodoros: number;
  remainingActiveDays: number;
};

// --- 定数 ---

/** 振り返り ready 判定に必要な最低ポモドーロ数 */
const MIN_POMODOROS_FOR_READY = 4;

/** 振り返り ready 判定に必要な最低アクティブ日数 */
const MIN_ACTIVE_DAYS_FOR_READY = 2;

const INITIAL_DATA: ReviewReadinessData = {
  weekStartDate: "",
  pomodoroCount: 0,
  activeDays: 0,
  reviewId: "",
  isReviewCompleted: false,
  remainingPomodoros: MIN_POMODOROS_FOR_READY,
  remainingActiveDays: MIN_ACTIVE_DAYS_FOR_READY,
};

// --- dismiss 状態の永続化 ---

const DISMISS_KEY_PREFIX = "pomovue:review-banner-dismissed:";

const buildDismissKey = (weekStartDate: string): string => {
  return `${DISMISS_KEY_PREFIX}${weekStartDate.slice(0, 10)}`;
};

const saveDismissState = (weekStartDate: string): void => {
  localStorage.setItem(buildDismissKey(weekStartDate), "true");
};

const loadDismissState = (weekStartDate: string): boolean => {
  if (typeof window === "undefined" || !weekStartDate) return false;
  return localStorage.getItem(buildDismissKey(weekStartDate)) === "true";
};

// --- バナー状態の算出 ---

const computeBannerState = (data: ReviewReadinessData, isDismissed: boolean): BannerState => {
  const hasNoActivity = data.pomodoroCount === 0;
  if (hasNoActivity || data.isReviewCompleted || isDismissed) {
    return "hidden";
  }

  const isSunday = new Date().getDay() === 0;
  const isReady = data.remainingPomodoros === 0 && data.remainingActiveDays === 0 && isSunday;

  return isReady ? "ready" : "progress";
};

// --- API フェッチ ---

const fetchReadiness = async (): Promise<ReviewReadinessData> => {
  const response = await fetch(API_ROUTES.weeklyReviews.readiness);
  if (!response.ok) {
    await throwApiError(response, "振り返り準備状況の取得に失敗しました");
  }
  const json = (await response.json()) as { data: ReviewReadinessData };
  return json.data;
};

// --- Hook ---

type UseGetReviewReadinessReturn = {
  bannerState: BannerState;
  data: ReviewReadinessData;
  reviewId: string;
  dismiss: () => void;
  refetch: () => void;
  silentRefetch: () => void;
};

export const useGetReviewReadiness = (): UseGetReviewReadinessReturn => {
  const [dismissed, setDismissed] = useState<boolean>(false);

  const fetcher = useCallback(async (): Promise<ReviewReadinessData> => {
    return fetchReadiness();
  }, []);

  const { data, refetch, silentRefetch } = useQuery<ReviewReadinessData>({
    fetcher,
    initialData: INITIAL_DATA,
  });

  const bannerState = useMemo(
    (): BannerState => computeBannerState(data, dismissed || loadDismissState(data.weekStartDate)),
    [data, dismissed],
  );

  const dismiss = useCallback((): void => {
    if (data.weekStartDate) {
      saveDismissState(data.weekStartDate);
    }
    setDismissed(true);
  }, [data.weekStartDate]);

  return {
    bannerState,
    data,
    reviewId: data.reviewId,
    dismiss,
    refetch,
    silentRefetch,
  };
};

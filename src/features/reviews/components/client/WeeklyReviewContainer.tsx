"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

import { useGetWeeklyReviewByWeek } from "../../hooks/query/useGetWeeklyReviewByWeek";
import { WeeklyReviewPresenter } from "./WeeklyReviewPresenter";

export const WeeklyReviewContainer = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const weekStart = searchParams.get("start");

  const { data, isLoading } = useGetWeeklyReviewByWeek(weekStart);

  const navigateToWeek = useCallback(
    (start: string): void => {
      router.push(`/review?period=week&start=${start}`);
    },
    [router],
  );

  const handlePrev = useCallback((): void => {
    if (data.navigation.prevWeekStart) {
      navigateToWeek(data.navigation.prevWeekStart);
    }
  }, [data.navigation.prevWeekStart, navigateToWeek]);

  const handleNext = useCallback((): void => {
    if (data.navigation.nextWeekStart) {
      navigateToWeek(data.navigation.nextWeekStart);
    }
  }, [data.navigation.nextWeekStart, navigateToWeek]);

  return (
    <WeeklyReviewPresenter
      review={data.review}
      stats={data.stats}
      navigation={data.navigation}
      isLoading={isLoading}
      onPrev={handlePrev}
      onNext={handleNext}
    />
  );
};

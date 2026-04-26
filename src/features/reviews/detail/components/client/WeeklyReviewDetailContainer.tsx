"use client";

import { WeeklyReviewDetailPresenter } from "./WeeklyReviewDetailPresenter";
import { useGetWeeklyReview } from "../../hooks/query/useGetWeeklyReview";
import { useGetWeeklyReviewStats } from "../../hooks/query/useGetWeeklyReviewStats";

type Props = {
  id: string;
};

export function WeeklyReviewDetailContainer({ id }: Props) {
  const { data: review, isLoading: reviewLoading } = useGetWeeklyReview(id);
  const { data: stats, isLoading: statsLoading } = useGetWeeklyReviewStats(id);

  return (
    <WeeklyReviewDetailPresenter
      review={review}
      stats={stats}
      isLoading={reviewLoading || statsLoading}
    />
  );
}

"use client";

import { WeeklyReviewsListPresenter } from "./WeeklyReviewsListPresenter";
import { useGetWeeklyReviews } from "../../hooks/query/useGetWeeklyReviews";

export function WeeklyReviewsListContainer() {
  const { data, isLoading } = useGetWeeklyReviews();

  return <WeeklyReviewsListPresenter data={data} isLoading={isLoading} />;
}

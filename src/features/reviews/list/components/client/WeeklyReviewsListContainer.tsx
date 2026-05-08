"use client";

import { useGetWeeklyReviews } from "../../hooks/query/useGetWeeklyReviews";
import { WeeklyReviewsListPresenter } from "./WeeklyReviewsListPresenter";

export const WeeklyReviewsListContainer = () => {
  const { data, isLoading } = useGetWeeklyReviews();

  return <WeeklyReviewsListPresenter data={data} isLoading={isLoading} />;
};

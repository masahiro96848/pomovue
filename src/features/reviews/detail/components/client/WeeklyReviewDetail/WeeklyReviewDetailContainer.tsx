"use client";

import { WeeklyReviewDetailPresenter } from "./WeeklyReviewDetailPresenter";

type Props = {
  id: string;
};

export function WeeklyReviewDetailContainer({ id }: Props) {
  return <WeeklyReviewDetailPresenter id={id} />;
}

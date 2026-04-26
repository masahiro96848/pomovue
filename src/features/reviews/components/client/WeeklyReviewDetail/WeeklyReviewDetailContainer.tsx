"use client";

import { WeeklyReviewDetailPage } from "../../../WeeklyReviewDetailPage";

type Props = {
  id: string;
};

export function WeeklyReviewDetailContainer({ id }: Props) {
  return <WeeklyReviewDetailPage id={id} />;
}

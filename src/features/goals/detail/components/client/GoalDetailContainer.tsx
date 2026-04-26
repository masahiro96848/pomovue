"use client";

import { GoalDetailPresenter } from "./GoalDetailPresenter";

type Props = {
  goalId: string;
};

export function GoalDetailContainer({ goalId }: Props) {
  return <GoalDetailPresenter goalId={goalId} />;
}

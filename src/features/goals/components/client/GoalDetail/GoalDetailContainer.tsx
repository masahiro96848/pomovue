"use client";

import { GoalDetailPage } from "../../../GoalDetailPage";

type Props = {
  goalId: string;
};

export function GoalDetailContainer({ goalId }: Props) {
  return <GoalDetailPage goalId={goalId} />;
}
